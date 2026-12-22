import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { deadline, overdue, writable } from "../lib/model";
import { api, exchange, pages, Revoked, seal, unseal } from "../lib/google";
import { validate } from "../lib/storage";
import { requireSession } from "../lib/auth";
test("session guard rejects missing and expired sessions", () => {
  assert.throws(() => requireSession(null));
  assert.throws(() => requireSession({ userId: "a", expires: new Date(0) }));
});
test("deadlines use UTC and ignore submitted work", () => {
  const due = deadline({ year: 2026, month: 4, day: 1 }, { hours: 12 });
  assert.equal(due, "2026-04-01T12:00:00.000Z");
  const i = { kind: "assignment" as const, title: "Test", id: "1", due };
  assert.ok(overdue(i, Date.parse(due!) + 1));
  assert.ok(!overdue({ ...i, status: "TURNED_IN" }, Date.parse(due!) + 1));
  assert.ok(
    !writable.safeParse({ ...i, id: crypto.randomUUID(), google: true })
      .success,
  );
});
test("file signature and size checks", () => {
  assert.throws(() => validate(Buffer.from("fake"), "application/pdf"));
  assert.throws(() => validate(Buffer.alloc(4100000), "image/png"));
  validate(Buffer.from("%PDF-1.7"), "application/pdf");
});
test("encrypted refresh tokens are bound to the user", () => {
  process.env.GOOGLE_TOKEN_ENCRYPTION_KEY = randomBytes(32).toString("base64");
  const token = seal("fixture", "a");
  assert.equal(unseal(token, "a"), "fixture");
  assert.throws(() => unseal(token, "b"));
});
test("pagination follows tokens, deduplicates resources and handles empty lists", async (t) => {
  t.mock.method(globalThis, "fetch", async (url: string) =>
    Response.json(
      url.includes("empty")
        ? {}
        : url.includes("pageToken=two")
          ? { courses: [{ id: "a" }, { id: "b" }] }
          : { courses: [{ id: "a" }], nextPageToken: "two" },
    ),
  );
  assert.equal((await pages("fixture", "", "courses")).length, 2);
  assert.deepEqual(await pages("fixture", "/empty", "courses"), []);
});
test("permission errors, token expiry and revoked refresh", async (t) => {
  t.mock.method(globalThis, "fetch", async (url: string) =>
    Response.json(
      { error: "invalid_grant" },
      { status: url === "expired" ? 401 : 403 },
    ),
  );
  await assert.rejects(api("expired", "fixture"), /expired/);
  await assert.rejects(api("denied", "fixture"), /denied/);
  await assert.rejects(exchange({}), Revoked);
});
