import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import assert from "node:assert/strict";
const client = new Client({ name: "semester-smoke", version: "1.0.0" });
await client.connect(
  new StreamableHTTPClientTransport(
    new URL(process.argv[2] || "http://localhost:3187/mcp"),
  ),
);
try {
  const { tools } = await client.listTools();
  assert.equal(tools.length, 3);
  for (const t of tools) assert(t.annotations.readOnlyHint);
  for (const [name, args, check] of [
    [
      "semester_help",
      { topic: "classroom" },
      (v) => v.steps.includes("Sync now"),
    ],
    [
      "find_nmiet_documents",
      { department: "comp", year: "Third" },
      (v) => v.results[0].documents.length === 1,
    ],
    [
      "check_timetable",
      { text: "Mon 09:00-10:00 Physics\nMon 09:30-10:30 Maths" },
      (v) => v.overlaps.length === 2,
    ],
  ]) {
    const r = await client.callTool({ name, arguments: args });
    assert(!r.isError);
    assert(check(JSON.parse(r.content[0].text)));
    console.log(name, "passed");
  }
} finally {
  await client.close();
}
