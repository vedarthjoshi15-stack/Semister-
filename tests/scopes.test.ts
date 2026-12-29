import test from "node:test";
import assert from "node:assert/strict";
import { hasClassroomScopes, scopes } from "../lib/google";
test("Google coursework alias still requires every Classroom permission", () => {
  const full = scopes.join(" ");
  const alias = full.replace("coursework.me", "student-submissions.me");
  assert.ok(hasClassroomScopes(full));
  assert.ok(hasClassroomScopes(alias));
  for (const permission of alias.split(" "))
    assert.equal(hasClassroomScopes(alias.replace(permission, "")), false);
  assert.equal(hasClassroomScopes(), false);
});
