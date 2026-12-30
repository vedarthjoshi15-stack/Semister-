import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { encode } from "next-auth/jwt";
import { NextRequest } from "next/server";
import test from "node:test";
import assert from "node:assert/strict";
test("full migration, authenticated API isolation and idempotent sync", async (t) => {
  const pg = await PGlite.create();
  await pg.exec(
    readFileSync("prisma/migrations/001_init/migration.sql", "utf8"),
  );
  const server = new PGLiteSocketServer({
    db: pg,
    host: "127.0.0.1",
    port: 55489,
  });
  await server.start();
  const secret = randomBytes(32).toString("base64"),
    origin = "http://localhost:3000";
  Object.assign(process.env, {
    DATABASE_URL:
      "postgresql://postgres@127.0.0.1:55489/postgres?connection_limit=1&sslmode=disable",
    AUTH_SECRET: secret,
    AUTH_URL: origin,
    AUTH_GOOGLE_ID: "fixture",
    AUTH_GOOGLE_SECRET: "fixture",
    GOOGLE_TOKEN_ENCRYPTION_KEY: secret,
  });
  const { db, save } = await import("../lib/db");
  t.after(async () => {
    await db.$disconnect();
    await server.stop();
    await pg.close();
  });
  const { GET, DELETE, PUT } = await import("../app/api/workspace/route");
  const file = await import("../app/api/files/route");
  const { sync } = await import("../lib/sync");
  const { POST: connect } = await import("../app/api/classroom/connect/route");
  const { GET: callback } = await import("../app/api/classroom/callback/route");
  const { seal } = await import("../lib/google");
  await db.user.createMany({ data: [{ id: "a" }, { id: "b" }] });
  const sid = (
    await db.session.create({
      data: { userId: "a", expires: new Date(Date.now() + 600000) },
    })
  ).id;
  const cookie =
    "next-auth.session-token=" + (await encode({ secret, token: { sid } }));
  const req = (method = "GET", body?: unknown, path = "/api/workspace") =>
    new NextRequest(origin + path, {
      method,
      headers: { cookie, origin },
      body: JSON.stringify(body),
    });
  assert.equal(
    (await GET(new NextRequest(origin + "/api/workspace"))).status,
    401,
  );
  assert.equal(
    (
      await PUT(
        new NextRequest(origin + "/api/workspace", {
          method: "PUT",
          headers: { cookie, origin: "https://another.example" },
        }),
      )
    ).status,
    403,
  );
  const consent = new URL(
    (await (await connect(req("POST", {}, "/api/classroom/connect"))).json())
      .url,
  );
  assert.equal(consent.searchParams.get("code_challenge_method"), "S256");
  assert.ok(
    consent.searchParams
      .get("scope")
      ?.includes("classroom.coursework.me.readonly"),
  );
  assert.equal(
    (
      await callback(
        req("GET", undefined, "/api/classroom/callback?state=wrong"),
      )
    ).status,
    400,
  );
  const state = consent.searchParams.get("state");
  const denied = () =>
    callback(
      req(
        "GET",
        undefined,
        "/api/classroom/callback?error=access_denied&state=" + state,
      ),
    );
  assert.equal((await denied()).status, 302);
  assert.equal((await denied()).status, 400);
  const id = crypto.randomUUID();
  for (const kind of [
    "assignment",
    "submission",
    "personalNote",
    "personalFile",
  ] as const) {
    await save("b", { id, kind, title: "Private", grade: "99" });
    assert.equal((await DELETE(req("DELETE", { kind, id }))).status, 404);
  }
  assert.equal(
    (await file.GET(req("GET", undefined, "/api/files?id=" + id))).status,
    404,
  );
  assert.deepEqual((await (await GET(req())).json()).rows, []);
  assert.equal(
    (
      await PUT(
        req("PUT", { id, kind: "personalNote", title: "Mine", userId: "b" }),
      )
    ).status,
    200,
  );
  assert.equal(
    (
      (await db.personalNote.findFirstOrThrow({ where: { userId: "b" } }))
        .data as { title: string }
    ).title,
    "Private",
  );
  assert.equal((await (await GET(req())).json()).rows[0].title, "Mine");
  assert.equal(await db.personalNote.count(), 2);
  const { POST: importSchedule } = await import("../app/api/timetable/route");
  const lecture = {
    title: "Lecture",
    day: "Monday",
    start: "11:00",
    end: "12:00",
    room: "A1",
    userId: "b",
  };
  const upload = (data: unknown) =>
    importSchedule(req("POST", data, "/api/timetable"));
  assert.equal(
    (await upload([lecture, { ...lecture, start: "24:30" }])).status,
    400,
  );
  assert.equal(await db.timetableSession.count(), 0);
  assert.equal((await (await upload([lecture, lecture])).json()).count, 1);
  assert.equal((await (await upload([lecture])).json()).count, 0);
  assert.equal(await db.timetableSession.count({ where: { userId: "a" } }), 1);
  assert.equal(await db.timetableSession.count({ where: { userId: "b" } }), 0);
  assert.equal(
    (
      await PUT(
        req("PUT", {
          id: "profile",
          title: "Student",
          kind: "academicProfile",
          college: "Example",
          department: "Math",
          semester: "1",
        }),
      )
    ).status,
    200,
  );
  assert.equal(await db.semester.count(), 1);
  await db.classroomConnection.update({
    where: { userId: "a" },
    data: { token: seal("fixture", "a") },
  });
  let fail = false,
    revoked = false,
    me = false;
  t.mock.method(globalThis, "fetch", async (url: string) => {
    if (url.includes("oauth2"))
      return revoked
        ? Response.json({ error: "invalid_grant" }, { status: 400 })
        : Response.json({ access_token: "fixture" });
    if (url.includes("studentSubmissions")) {
      me = new URL(url).searchParams.get("userId") === "me";
      return Response.json({
        studentSubmissions: [{ id: "s", courseWorkId: "w", assignedGrade: 5 }],
      });
    }
    if (url.endsWith("/courseWork"))
      return fail
        ? Response.json({}, { status: 403 })
        : Response.json({ courseWork: [{ id: "w", title: "Lab" }] });
    return Response.json({ courses: [{ id: "123", name: "Math" }] });
  });
  assert.equal(await sync("a"), "Synced");
  assert.ok(me);
  assert.equal(await sync("a"), "Synced");
  assert.equal(await db.assignment.count({ where: { userId: "a" } }), 1);
  assert.equal(
    (await db.submission.findFirstOrThrow({ where: { userId: "a" } }))
      .assignmentId,
    "123/assignment/w",
  );
  fail = true;
  assert.match(await sync("a"), /incomplete/);
  assert.equal(await db.assignment.count({ where: { userId: "a" } }), 1);
  assert.equal(
    (await (await GET(req())).json()).rows.some(
      (i: { kind: string }) => i.kind === "submission",
    ),
    false,
  );
  revoked = true;
  assert.match(await sync("a"), /revoked/);
  assert.equal((await db.classroomConnection.findFirstOrThrow()).token, null);
});
