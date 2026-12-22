import { db, save, table } from "./db";
import { type Item, type Kind } from "./model";
import { Problem } from "./auth";
import { pages, resources, exchange, Revoked, unseal } from "./google";
import { isDeepStrictEqual } from "node:util";
const remote: Kind[] = [
  "course",
  "courseMembership",
  "material",
  "classroomTopic",
  "assignment",
  "announcement",
  "attachment",
  "submission",
];
function freshAssignment(id: string, rows: Item[]) {
  return rows.some((r) => r.kind === "assignment" && r.id === id)
    ? { assignmentId: id }
    : {};
}
export async function sync(userId: string) {
  const connection = await db.classroomConnection.findUnique({
    where: { userId },
  });
  if (!connection?.token) throw new Problem("Connect Classroom first");
  const lease = new Date(Date.now() + 300000);
  const lock = await db.classroomConnection.updateMany({
    where: {
      userId,
      token: connection.token,
      OR: [{ lease: null }, { lease: { lt: new Date() } }],
    },
    data: { lease },
  });
  if (!lock.count) throw new Problem("Sync in progress", 409);
  const id = crypto.randomUUID();
  let status = "Sync interrupted. Retry.",
    revoked = false,
    ok = false;
  try {
    const { access_token: token } = await exchange({
      grant_type: "refresh_token",
      refresh_token: unseal(connection.token, userId),
    });
    const courses = await pages(
      token,
      "",
      "courses",
      { studentId: "me", courseStates: "ACTIVE" },
      connection.archived,
    );
    const records: Item[] = [],
      failed = new Set<string>();
    for (const c of courses) {
      let result = "Synced";
      try {
        records.push(...(await resources(token, c)));
      } catch (e) {
        result = e instanceof Problem ? e.message : "Retry sync";
        failed.add(c.id);
      }
      records.push({
        kind: "courseMembership",
        id: c.id + "/member",
        title: c.name,
        google: true,
        parent: c.id,
      });
      records.push({
        id: c.id,
        kind: "course",
        title: c.name,
        text: c.section,
        url: c.alternateLink,
        google: true,
        status: result,
      });
    }
    await db.$transaction(
      async (tx) => {
        const active = await tx.classroomConnection.updateMany({
          where: { userId, lease },
          data: { status: "Saving" },
        });
        if (!active.count) throw new Problem("Sync cancelled");
        for (const kind of remote) {
          const t = table(kind, tx);
          const old = await t.findMany({ where: { userId, source: "google" } });
          const fresh = new Map(
            records.filter((i) => i.kind === kind).map((i) => [i.id, i]),
          );
          const remove: string[] = [];
          for (const r of old) {
            const i = fresh.get(r.id);
            if (!i) {
              if (!failed.has(r.id.split("/")[0])) remove.push(r.id);
            } else if (isDeepStrictEqual(r.data, JSON.parse(JSON.stringify(i))))
              fresh.delete(i.id);
            else {
              await t.update({
                where: { userId_id: { userId, id: r.id } },
                data: { data: JSON.parse(JSON.stringify(i)) },
              });
              fresh.delete(i.id);
            }
          }
          if (remove.length)
            await t.deleteMany({
              where: { userId, source: "google", id: { in: remove } },
            });
          if (fresh.size)
            await t.createMany({
              data: [...fresh.values()].map((i) => ({
                userId,
                id: i.id,
                ...(kind !== "course" && { courseId: i.id.split("/")[0] }),
                ...(kind === "submission" &&
                  i.parent &&
                  freshAssignment(i.parent, records)),
                data: JSON.parse(JSON.stringify(i)),
                source: "google",
              })),
            });
        }
      },
      { timeout: 30000 },
    );
    ok = !failed.size;
    status = ok ? "Synced" : failed.size + " course(s) incomplete. Retry sync.";
  } catch (e) {
    revoked = e instanceof Revoked;
    status =
      e instanceof Problem
        ? e.message
        : "Network or storage error. Retry sync.";
  } finally {
    const updated = await db.classroomConnection.updateMany({
      where: { userId, lease },
      data: {
        lease: null,
        status,
        ...(revoked && { token: null }),
        ...(ok && { lastSync: new Date() }),
      },
    });
    if (updated.count)
      await save(userId, { kind: "syncLog", id, title: status });
  }
  return status;
}
