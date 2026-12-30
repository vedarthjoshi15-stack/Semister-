import test from "node:test";
import assert from "node:assert/strict";
import { programmes, departmentId } from "../lib/nmiet";
test("NMIET documents are unique public institute PDFs", () => {
  const urls = programmes.flatMap(([, p]) => p.docs.map((d) => d.url));
  assert.equal(urls.length, 38);
  assert.equal(new Set(urls).size, urls.length);
  for (const url of urls)
    assert.match(
      url,
      /^https:\/\/www\.nmiet\.edu\.in\/wp-content\/uploads\/.+\.pdf$/i,
    );
});
test("Academic Drive chooses department and common first-year documents", () => {
  assert.equal(departmentId("Computer Engineering", "4"), "comp");
  assert.equal(departmentId("IT", "2"), "first");
  assert.equal(departmentId("AI & DS", "5"), "aids");
  assert.equal(departmentId("MCA", "1"), "mca");
  assert.equal(departmentId("Other"), "");
});
