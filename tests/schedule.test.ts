import { test } from "node:test";
import assert from "node:assert/strict";
import { parseSchedule, lesson, sameDay } from "../lib/schedule";
test("time rows, rooms and weekly recurrence", () => {
  const { rows } = parseSchedule(
    'Day,Start,End,Subject,Room\nMon,09:00,10:00,"Logic, Maths",203\nMon,09:00,10:00,"Logic, Maths",203\nFri,14:00,15:00,Lab,B1',
  );
  assert.equal(rows.length, 2);
  assert.equal(rows[0].title, "Logic, Maths");
  assert.equal(rows[1].room, "B1");
  for (const day of [4, 11, 18, 25])
    assert(
      sameDay(
        { ...rows[0], id: "a", kind: "timetableSession" },
        new Date(2027, 0, day),
      ),
    );
});
test("grid in either direction preserves missing classes and skips breaks", () => {
  const a = parseSchedule(
    "Day,09:00-10:00,10:00-11:00,11:00-12:00\nMonday,DBMS,Lunch,Java\nTuesday,,Maths,",
  ).rows;
  assert.deepEqual(
    a.map((r) => r.start),
    ["09:00", "11:00", "10:00"],
  );
  const b = parseSchedule(
    "Time\tMonday\tTuesday\n09:00-10:00\tDBMS\tMaths",
  ).rows;
  assert.deepEqual(
    b.map((r) => r.day),
    ["Monday", "Tuesday"],
  );
});
test("scan with AM and PM times, invalid ranges, lunch, missing days", () => {
  const { rows } = parseSchedule(
    "Wed 9:30 AM to 10:30 AM Physics\nFri 1:00 pm - 2:00 pm Maths\nSat 10:00 - 09:00 Invalid\nSunday 09:00 - 10:00 Lunch",
  );
  assert.deepEqual(
    rows.map((r) => r.start),
    ["09:30", "13:00"],
  );
  assert(!lesson.safeParse({ ...rows[0], day: "Unknown" }).success);
});
import { arrange } from "../lib/reader";
test("empty PDF grid period keeps the later class in its column", () => {
  const text = arrange(
    [
      ["Day", 0, 0],
      ["09:00-10:00", 100, 0],
      ["10:00-11:00", 200, 0],
      ["Monday", 0, 30],
      ["Java", 210, 30],
    ].map(([text, x, y]) => ({
      text: String(text),
      x: Number(x),
      y: Number(y),
      h: 12,
      w: 60,
    })),
  );
  assert.equal(parseSchedule(text).rows[0].start, "10:00");
});
