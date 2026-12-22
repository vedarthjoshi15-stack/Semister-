import { z } from "zod";
export const kinds = [
  "institution",
  "department",
  "semester",
  "academicProfile",
  "course",
  "courseMembership",
  "classroomTopic",
  "material",
  "attachment",
  "folder",
  "personalFile",
  "assignment",
  "submission",
  "announcement",
  "timetableSession",
  "syllabus",
  "syllabusUnit",
  "syllabusTopic",
  "studyProgress",
  "personalNote",
  "favourite",
  "reminder",
  "notification",
  "syncJob",
  "syncLog",
  "aIConversation",
] as const;
export type Kind = (typeof kinds)[number];
const short = z.string().max(220);
export const item = z.object({
  kind: z.enum(kinds),
  id: short.min(1),
  title: short.trim().min(1),
  subject: short.optional(),
  topic: short.optional(),
  text: z.string().max(20000).optional(),
  url: z
    .string()
    .url()
    .regex(/^https:\/\//)
    .max(4000)
    .optional(),
  category: short.optional(),
  faculty: short.optional(),
  due: z.string().datetime().optional(),
  priority: short.optional(),
  done: z.boolean().optional(),
  important: z.boolean().optional(),
  revised: z.boolean().optional(),
  checklist: z
    .array(z.object({ title: short, done: z.boolean() }))
    .max(100)
    .optional(),
  reminder: z.string().datetime().optional(),
  day: short.optional(),
  start: z
    .string()
    .regex(/^\d\d:\d\d$/)
    .optional(),
  end: z
    .string()
    .regex(/^\d\d:\d\d$/)
    .optional(),
  room: short.optional(),
  division: short.optional(),
  batch: short.optional(),
  college: short.optional(),
  department: short.optional(),
  degree: short.optional(),
  year: short.optional(),
  semester: short.optional(),
  zone: short
    .refine((v) => {
      try {
        new Intl.DateTimeFormat("en", { timeZone: v });
        return true;
      } catch {
        return false;
      }
    })
    .optional(),
  parent: short.optional(),
  status: short.optional(),
  grade: short.optional(),
  mime: short.optional(),
  size: z.number().optional(),
  hash: short.optional(),
  created: short.optional(),
  google: z.boolean().optional(),
});
export type Item = z.infer<typeof item>;
export const writable = item.refine(
  (i) =>
    !i.google &&
    !i.grade &&
    !i.status &&
    (i.kind !== "timetableSession" || !!(i.day && i.start && i.end)) &&
    [
      "academicProfile",
      "course",
      "folder",
      "assignment",
      "timetableSession",
      "syllabus",
      "syllabusUnit",
      "syllabusTopic",
      "personalNote",
      "favourite",
      "reminder",
      "studyProgress",
    ].includes(i.kind) &&
    (i.kind === "academicProfile"
      ? i.id === "profile"
      : /^[a-f0-9-]{36}$/.test(i.id)) &&
    (!i.start || (!!i.end && i.start < i.end)),
);
export function pending(i: Item) {
  return (
    i.kind === "assignment" &&
    !i.done &&
    !["TURNED_IN", "RETURNED"].includes(i.status || "")
  );
}
export function overdue(i: Item, now = Date.now()) {
  return pending(i) && !!i.due && Date.parse(i.due) < now;
}
export function deadline(
  d?: { year: number; month: number; day: number },
  t?: { hours?: number; minutes?: number; seconds?: number },
) {
  return d
    ? new Date(
        Date.UTC(
          d.year,
          d.month - 1,
          d.day,
          t ? (t.hours ?? 0) : 23,
          t ? (t.minutes ?? 0) : 59,
          t?.seconds ?? 0,
        ),
      ).toISOString()
    : undefined;
}
export function owned(userId: string, id: string) {
  return { userId_id: { userId, id } };
}
export function suggestTopic(i: Item, topics: Item[]) {
  const norm = (s: string) =>
    s
      .toLocaleLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  const text = " " + norm([i.title, i.topic].join(" ")) + " ";
  const matches = topics.filter(
    (t) =>
      t.subject === i.subject &&
      norm(t.title).length >= 6 &&
      text.includes(" " + norm(t.title) + " "),
  );
  return matches.length === 1 ? matches[0] : undefined;
}
