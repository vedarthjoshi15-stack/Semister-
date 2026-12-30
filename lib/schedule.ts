import { days } from "./demo";
import type { Item } from "./model";
import { z } from "zod";
const clock = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
export const lesson = z
  .object({
    day: z.string().refine((s) => days.includes(s)),
    start: clock,
    end: clock,
    title: z.string().trim().min(1).max(160),
    room: z.string().trim().max(120).default(""),
  })
  .refine((v) => v.end > v.start);
export type Lesson = z.infer<typeof lesson>;
export function signature(i: Pick<Item, "day" | "start" | "end" | "title">) {
  return [i.day, i.start, i.end, i.title.trim().toLowerCase()].join("|");
}
export function sameDay(i: Item, date: Date) {
  return i.day === days[(date.getDay() + 6) % 7];
}
function weekday(s: string) {
  return days.find(
    (d) => s.trim().slice(0, 3).toLowerCase() === d.slice(0, 3).toLowerCase(),
  );
}
const range =
  /\b(\d{1,2}(?:[:.]\d{2})?\s*(?:am|pm)?)\s*(?:[-–—]|to)\s*(\d{1,2}(?:[:.]\d{2})?\s*(?:am|pm)?)\b/gi;
function toClock(s: string) {
  const m = s.trim().match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?$/i);
  if (!m) return "";
  let h = Number(m[1]);
  if (m[3]) {
    if (h < 1 || h > 12) return "";
    h = (h % 12) + (/pm/i.test(s) ? 12 : 0);
  } else if (h >= 1 && h <= 6 && m[1].length === 1) h += 12;
  return String(h).padStart(2, "0") + ":" + (m[2] || "00");
}
// Keep empty cells so a free period cannot shift later classes.
function splitCells(s: string) {
  const cells: string[] = [];
  let quoted = false,
    cell = "";
  for (const c of s) {
    if (c === '"') quoted = !quoted;
    if (!quoted && /[,;|\t]/.test(c)) {
      cells.push(cell);
      cell = "";
    } else cell += c;
  }
  cells.push(cell);
  return cells;
}
export function parseSchedule(text: string) {
  const rows: Lesson[] = [];
  let skipped = 0;
  let times: string[][] = [],
    cols: (string | undefined)[] = [],
    headers: string[] = [];
  function add(
    day: string | undefined,
    a: string,
    b: string,
    name: string,
    room = "",
  ) {
    const title = name.trim().replace(/^[,;|\s:-]+|[,;|\s]+$/g, "");
    if (
      !title ||
      /^(break|lunch|recess|free|tea break|lunch break|off|[-–]+)$/i.test(title)
    )
      return;
    const result = lesson.safeParse({
      day,
      start: toClock(a),
      end: toClock(b),
      title,
      room,
    });
    if (result.success) rows.push(result.data);
    else skipped++;
  }
  for (const line of text.replace(/\r/g, "").split("\n").slice(0, 500)) {
    const s = line.trim();
    if (!s) continue;
    if (s.length > 2000) {
      skipped++;
      continue;
    }
    const separated = /[,;|\t]/.test(s);
    const cells = (separated ? splitCells(s) : s.split(/\s{2,}/)).map((c) =>
      c.trim().replace(/^"|"$/g, "").replace(/""/g, '"'),
    );
    const periods = Array.from(s.matchAll(range));
    const d = weekday(cells[0]);
    if (!d && periods.length >= 2) {
      headers = [];
      times = periods.map((m) => [m[1], m[2]]);
      cols = [];
      continue;
    }
    if (cells.filter((c) => weekday(c)).length >= 2) {
      headers = [];
      cols = cells.slice(weekday(cells[0]) ? 0 : 1).map(weekday);
      times = [];
      continue;
    }
    if (cols.length && periods.length === 1 && !d) {
      cols.forEach((day, i) => {
        if (day) add(day, periods[0][1], periods[0][2], cells[i + 1] || "");
      });
      continue;
    }
    if (
      cells.some((c) => /^day$/i.test(c)) &&
      cells.some((c) => /^start/i.test(c))
    ) {
      headers = cells.map((c) => c.toLowerCase());
      continue;
    }
    if (headers.length) {
      const val = (r: RegExp) =>
        cells[headers.findIndex((v) => r.test(v))] || "";
      add(
        weekday(val(/^day/)),
        val(/^start/),
        val(/^end/),
        val(/subject|title|course|class|lecture/),
        val(/room|venue|location/),
      );
      continue;
    }
    if (!d) {
      if (periods.length) skipped++;
      continue;
    }
    if (times.length && !periods.length) {
      if (
        cells.length === 1 ||
        (!separated && cells.length !== times.length + 1)
      ) {
        skipped++;
        continue;
      }
      times.forEach(([a, b], i) => add(d, a, b, cells[i + 1] || ""));
      continue;
    }
    if (periods.length) {
      periods.forEach((p, i) => {
        const rest = s
          .slice(p.index! + p[0].length, periods[i + 1]?.index)
          .replace(/^\s*[,;|\t]\s*/, "")
          .trim();
        const [title, room] = rest.split(/\s*[,;|\t]\s*|\s+@\s+|\s+room\s+/i);
        add(
          d,
          p[1],
          p[2],
          title || s.slice(0, p.index).replace(/^\w+\s*/, ""),
          room,
        );
      });
      continue;
    }
    if (cells.length >= 4) add(d, cells[1], cells[2], cells[3], cells[4]);
    else skipped++;
  }
  return {
    rows: [...new Map(rows.map((v) => [signature(v), v])).values()],
    skipped,
  };
}
