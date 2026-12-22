import type { Item } from "./model";
export const example: Item = {
  kind: "academicProfile",
  id: "profile",
  title: "Demo Student",
  college: "NMIET",
  department: "Computer Engineering",
  degree: "BE · Second Year",
  year: "2026–27",
  semester: "4",
  division: "C",
  batch: "S10",
  zone: "Asia/Kolkata",
};
export const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
export function sample() {
  const subjects = [
    "Data Structures",
    "Operating Systems",
    "Computer Networks",
    "Discrete Mathematics",
  ];
  const rows: Item[] = [example];
  const add = (i: Omit<Item, "id">) =>
    rows.push({ ...i, id: crypto.randomUUID() });
  subjects.forEach((subject, n) => {
    add({ kind: "course", title: subject });
    add({
      kind: "assignment",
      subject,
      title: [
        "Implement a binary search tree",
        "CPU scheduling worksheet",
        "Subnetting exercise",
        "Graph theory problem set",
      ][n],
      due: new Date(Date.now() + (n + 1) * 86400000).toISOString(),
      priority: n ? "Medium" : "High",
    });
    add({
      kind: "syllabusTopic",
      subject,
      topic: "Unit 1",
      title: [
        "Tree traversal",
        "Processes and threads",
        "Network layers",
        "Graph theory",
      ][n],
      done: n === 0,
    });
    add({
      kind: "personalNote",
      title: [
        "Traversal notes",
        "Process lifecycle",
        "OSI model",
        "Bipartite graphs",
      ][n],
      subject,
      category: "Personal Notes",
      text: [
        "In-order traversal visits left subtree, root, then right subtree.",
        "Ready → Running → Waiting → Ready",
        "Review all seven layers, from physical to application.",
        "Every edge joins vertices from different sets.",
      ][n],
    });
    days
      .slice(0, 6)
      .forEach((day, d) =>
        add({
          kind: "timetableSession",
          day,
          subject: subjects[(n + d) % 4],
          title: subjects[(n + d) % 4],
          start: ["09:00", "10:00", "11:15", "13:00"][n],
          end: ["10:00", "11:00", "12:15", "15:00"][n],
          room: n === 3 ? "Lab 2" : "Room 30" + n,
          category: n === 3 ? "Practical" : "Lecture",
        }),
      );
  });
  return rows;
}
