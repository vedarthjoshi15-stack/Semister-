import test from "node:test";
import assert from "node:assert/strict";
import { suggestTopic, type Item } from "../lib/model";
test("topic suggestions require a unique phrase in the same subject", () => {
  const t: Item = {
    title: "Binary search",
    kind: "syllabusTopic",
    subject: "Algorithms",
    id: "1",
  };
  const material: Item = {
    title: "Binary search.pdf",
    kind: "material",
    subject: "Algorithms",
    id: "2",
  };
  assert.equal(suggestTopic(material, [t]), t);
  assert.equal(suggestTopic(material, [t, t]), undefined);
  assert.equal(suggestTopic(material, [{ ...t, subject: "Other" }]), undefined);
});
