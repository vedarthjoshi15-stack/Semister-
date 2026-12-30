"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { InstallButton } from "./pwa";
import { departmentId } from "@/lib/nmiet";
import Image from "next/image";
import { Importer } from "./importer";
import { StudentHelp } from "./student-help";
import { sameDay, type Lesson } from "@/lib/schedule";
import { Home } from "./home";
import { signOut } from "next-auth/react";
import {
  FileUp,
  LayoutDashboard,
  FolderOpen,
  GraduationCap,
  ListChecks,
  CalendarDays,
  BookOpen,
  Sparkles,
  CalendarRange,
  Star,
  Settings,
  Menu,
  Search,
  Bell,
  Sun,
  Moon,
  RefreshCw,
  ChevronRight,
  Plus,
  ArrowRight,
  Clock3,
  FileText,
  Folder,
  LayoutGrid,
  List,
  Upload,
  LogOut,
  ChevronLeft,
  CheckCircle2,
  ExternalLink,
  CloudOff,
  NotebookPen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { days, sample, example } from "@/lib/demo";
import {
  type Item,
  type Kind,
  pending,
  overdue,
  suggestTopic,
} from "@/lib/model";
import { Campus } from "./campus";
import { Modal, Editor, Tutor, request, label } from "./forms";
const nav = [
  "Dashboard",
  "Academic Drive",
  "Google Classroom",
  "Assignments",
  "Timetable",
  "Syllabus",
  "AI Assistant",
  "Calendar",
  "Favourites",
  "Settings",
];
const icons = [
  LayoutDashboard,
  FolderOpen,
  GraduationCap,
  ListChecks,
  CalendarDays,
  BookOpen,
  Sparkles,
  CalendarRange,
  Star,
  Settings,
];
type Data = {
  rows: Item[];
  connected?: boolean;
  status?: string;
  archived?: boolean;
  last?: string;
  ai?: boolean;
  storage?: boolean;
  classroom?: boolean;
};
function Brand() {
  return (
    <div className="brand">
      <span>
        <Image src="/mark.svg" width={44} height={44} alt="" unoptimized />
      </span>
      <div>
        Semester<small>By Vyoma</small>
      </div>
    </div>
  );
}
const byDue = (a: Item, b: Item) => (a.due || "z").localeCompare(b.due || "z");
const percent = (a: Item[]) =>
  a.length ? Math.round((a.filter((i) => i.done).length / a.length) * 100) : 0;
const key = (i: Item) => i.kind + ":" + i.id;
export default function Workspace({ configured }: { configured: boolean }) {
  const [data, update] = useState<Data>({ rows: [] }),
    [mode, modeSet] = useState(configured ? "loading" : "login"),
    [page, select] = useState(0),
    [dark, theme] = useState(false),
    [menu, toggle] = useState(false),
    [modal, show] = useState(""),
    [focus, pick] = useState<Item>(),
    [q, query] = useState(""),
    [now, tick] = useState(new Date(0)),
    [error, report] = useState(""),
    [busy, wait] = useState(false);
  const [grid, layout] = useState(true),
    [path, route] = useState<string[]>([]),
    [filter, filterBy] = useState("All"),
    [sort, order] = useState("Newest"),
    [month, shift] = useState(0),
    [recent, visit] = useState<string[]>([]);
  const [source, setSource] = useState<File>();
  const [saved, setSaved] = useState(false);
  const demo = mode === "demo",
    device = mode === "device",
    offline = device || demo,
    rows = data.rows,
    of = (kind: Kind) => rows.filter((i) => i.kind === kind),
    profile = of("academicProfile")[0];
  const zone =
    profile?.zone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const fmt = (
    d: string | Date,
    options: Intl.DateTimeFormatOptions = {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    },
  ) => new Date(d).toLocaleString("en-US", { timeZone: zone, ...options });
  const weekday = fmt(now, { weekday: "long" }),
    time = fmt(now, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  function go(n: number) {
    select(n);
    toggle(false);
    show("");
    filterBy("All");
    route([]);
    query("");
    report("");
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        query("");
        show("Search");
      }
    };
    window.addEventListener("keydown", shortcut);
    const timer = setInterval(() => tick(new Date()), 15000);
    async function load() {
      tick(new Date());
      theme(localStorage.theme === "dark");
      setSaved(!!localStorage.getItem("semester.planner"));
      if (
        sessionStorage.getItem("semester.active") &&
        localStorage.getItem("semester.planner")
      ) {
        update({ rows: JSON.parse(localStorage.getItem("semester.planner")!) });
        modeSet("device");
        return;
      }
      if (sessionStorage.demo) {
        update({ rows: JSON.parse(sessionStorage.demo) });
        modeSet("demo");
        return;
      }
      if (configured)
        try {
          const r = await fetch("/api/workspace");
          if (r.ok) {
            const d: Data = await r.json();
            update(d);
            modeSet("user");
            const status = new URLSearchParams(location.search).get(
              "classroom",
            );
            if (status) {
              select(2);
              history.replaceState({}, "", "/");
              if (status !== "connected")
                report(
                  status === "account"
                    ? "Use the same Google account you signed in with."
                    : status === "retry"
                      ? "Connected. Retry sync."
                      : "Permission declined or restricted. Check with your administrator.",
                );
            }
            if (!d.rows.some((i) => i.kind === "academicProfile")) {
              select(9);
              pick({ id: "profile", kind: "academicProfile", title: "" });
              show("edit");
            }
            return;
          }
          if (r.status !== 401) report("Workspace unavailable. Please retry.");
        } catch {
          report("Unable to reach the workspace.");
        }
      modeSet("login");
    }
    void load();
    return () => {
      clearInterval(timer);
      window.removeEventListener("keydown", shortcut);
    };
  }, [configured]);
  function local(next: Item[]) {
    if (device) {
      localStorage.setItem("semester.planner", JSON.stringify(next));
      sessionStorage.setItem("semester.active", "yes");
    } else sessionStorage.setItem("demo", JSON.stringify(next));
    update({ rows: next });
  }
  function review(file?: File) {
    setSource(file);
    show("import");
  }
  async function importLessons(items: Lesson[]) {
    if (offline)
      local([
        ...items.map((v) => ({
          ...v,
          id: crypto.randomUUID(),
          kind: "timetableSession" as const,
          category: /\blab\b|practical/i.test(v.title)
            ? "Practical"
            : "Lecture",
          created: new Date().toISOString(),
        })),
        ...rows,
      ]);
    else {
      await request("timetable", "POST", items);
      update(await request("workspace"));
    }
    shift(0);
    go(7);
  }
  async function commit(i: Item, file?: FormData) {
    if (offline)
      local([
        { ...i, created: i.created || now.toISOString() },
        ...rows.filter((x) => key(x) !== key(i)),
      ]);
    else {
      await request(
        file ? "files" : "workspace",
        file ? "POST" : "PUT",
        file || i,
      );
      update(await request("workspace"));
    }
    show("");
    if (i.kind === "academicProfile" && !profile) go(0);
    const uploaded = file?.get("file");
    if (file?.get("category") === "Timetable" && uploaded instanceof File)
      review(uploaded);
  }
  async function run(f: () => Promise<void>) {
    wait(true);
    report("");
    try {
      await f();
    } catch (e) {
      show("");
      report((e as Error).message);
    } finally {
      wait(false);
    }
  }
  function add(kind: Kind, defaults: Partial<Item> = {}) {
    pick({
      kind,
      title: "",
      id: kind === "academicProfile" ? "profile" : crypto.randomUUID(),
      ...defaults,
    });
    show("edit");
  }
  function detail(i: Item) {
    pick(i);
    show("detail");
    visit([key(i), ...recent.filter((id) => id !== key(i))].slice(0, 12));
  }
  function leave() {
    if (offline) {
      sessionStorage.removeItem("demo");
      sessionStorage.removeItem("semester.active");
      location.reload();
    } else void signOut({ callbackUrl: "/" });
  }
  function erase(kind: string, id = "") {
    if (
      !confirm(
        kind === "account"
          ? "Permanently delete all your data and uploads?"
          : kind === "disconnect"
            ? "Disconnect and remove imported records?"
            : "Delete this item?",
      )
    )
      return;
    void run(async () => {
      if (offline) local(rows.filter((r) => r.kind !== kind || r.id !== id));
      else {
        await request("workspace", "DELETE", { kind, id });
        if (kind === "account") {
          leave();
          return;
        }
        update(await request("workspace"));
      }
      show("");
    });
  }
  function sync(archived = data.archived) {
    void run(async () => {
      await request("classroom/sync?archived=" + !!archived, "POST");
      update(await request("workspace"));
    });
  }
  const legal = (
    <Modal close={() => show("")}>
      <h2>{modal}</h2>
      {modal === "Privacy policy" ? (
        <>
          <p>
            Vyoma uses your Google identity for sign-in. Academic details and
            personal records are private to your account. With separate consent,
            Semester reads your enrolled courses, posts, materials and your own
            submissions and grades. An encrypted refresh token enables
            background updates.
          </p>
          <p>
            Files stay in private storage. Only selected uploads go to Gemini
            when you agree. Google links retain Google’s access controls.
            Disconnect to clear imports, revoke access in your Google account,
            or delete your workspace in Settings. Export includes metadata.
            Download file contents separately.
          </p>
          <p>
            Device planners are stored in this browser until cleared and are
            visible to anyone using this browser profile. Demo data stays in
            this tab. Leave demo to clear it.
          </p>
        </>
      ) : (
        <p>
          Use only material you have permission to access and share. Follow your
          institution’s academic integrity rules. Check deadlines and grades in
          Classroom. Semester never submits work. Verify AI answers before
          relying on them.
        </p>
      )}
    </Modal>
  );
  const alerts = error && (
    <p role="alert" onClick={() => report("")}>
      {error}
    </p>
  );
  if (mode === "loading")
    return (
      <div className="loading animate-pulse">
        <Brand />
      </div>
    );
  if (mode === "login")
    return (
      <>
        <Home
          configured={configured}
          saved={saved}
          brand={<Brand />}
          open={(example, page = 0) => {
            go(page);
            if (example) {
              local(sample());
              modeSet("demo");
              return;
            }
            const stored = localStorage.getItem("semester.planner");
            const previous: Item[] = stored ? JSON.parse(stored) : [];
            update({ rows: previous });
            modeSet("device");
            sessionStorage.setItem("semester.active", "yes");
            if (!previous.some((i) => i.kind === "academicProfile")) {
              pick({ id: "profile", kind: "academicProfile", title: "" });
              show("edit");
            }
          }}
        />
        {["Privacy policy", "Terms of service"].includes(modal) && legal}
        {alerts}
      </>
    );
  const courses = of("course"),
    tasks = of("assignment").sort(byDue),
    topics = of("syllabusTopic"),
    files = of("personalFile"),
    news = of("announcement");
  const progress = (i: Item) =>
    of("studyProgress").find((r) => r.parent === key(i));
  const adjusted = tasks.map((i) => {
    const p = progress(i);
    return !p
      ? i
      : {
          ...i,
          priority: p.priority,
          reminder: p.reminder,
          checklist: p.checklist,
        };
  });
  const todo = adjusted.filter((i) => pending(i) && !progress(i)?.done);
  const sessions = of("timetableSession")
    .filter(
      (i) =>
        (!i.batch || i.batch === profile?.batch) &&
        (!i.division || i.division === profile?.division),
    )
    .sort((a, b) => a.start!.localeCompare(b.start!));
  const today = sessions.filter((i) => i.day === weekday);
  const next = today.find((i) => i.start! > time),
    practical = today.find((i) => i.category === "Practical" && i.end! > time);
  const drive = rows
    .filter((i) =>
      [
        "material",
        "attachment",
        "personalFile",
        "personalNote",
        "folder",
      ].includes(i.kind),
    )
    .map((i) => {
      const p = progress(i);
      return p
        ? {
            ...i,
            topic: p.topic || i.topic,
            category: p.category || i.category,
            faculty: p.faculty,
          }
        : i;
    });
  const favourite = (i: Item) =>
    of("favourite").find((r) => r.parent === key(i));
  const matches = (i: Item) =>
    [i.title, i.text, i.subject, i.topic, i.faculty, i.room, i.category, i.mime]
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase());
  const notes = [
    ...todo.filter(
      (i) =>
        (i.reminder && Date.parse(i.reminder) <= +now) ||
        (i.due && Date.parse(i.due) < +now + 86400000),
    ),
    ...news.slice(0, 5),
  ];
  const themeButton = (
    <button
      aria-label="Toggle colour mode"
      onClick={() => {
        localStorage.setItem("theme", dark ? "light" : "dark");
        theme(!dark);
      }}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
  const syncButton = (
    <Button disabled={busy} onClick={() => sync()}>
      <RefreshCw className={busy ? "animate-spin" : ""} />
      Sync now
    </Button>
  );
  function remaining(d: string) {
    const mins = Math.ceil((Date.parse(d) - +now) / 60000);
    return mins <= 0
      ? "Overdue"
      : mins > 1440
        ? Math.floor(mins / 1440) + "d left"
        : Math.floor(mins / 60) + "h " + (mins % 60) + "m left";
  }
  function list(items: Item[], empty = "Nothing here yet.") {
    return items.length ? (
      items.map((i, n) => {
        const session = i.kind === "timetableSession",
          live =
            session && i.day === weekday && i.start! <= time && i.end! > time;
        const Icon = session
          ? Clock3
          : i.kind === "assignment"
            ? ListChecks
            : i.kind === "folder"
              ? Folder
              : i.kind === "course"
                ? Folder
                : i.kind === "personalNote"
                  ? NotebookPen
                  : FileText;
        return (
          <button
            className={"row " + (live ? "live" : "")}
            key={key(i)}
            onClick={() => detail(i)}
          >
            {session ? (
              <strong>
                {i.start}
                <small>{i.end}</small>
              </strong>
            ) : (
              <span className={"glyph c" + (n % 4)}>
                <Icon />
              </span>
            )}
            <div>
              <b>{i.title}</b>
              <small>
                {(session
                  ? [i.category, i.room, i.faculty]
                  : [
                      i.subject,
                      i.topic,
                      i.status,
                      i.category,
                      i.important && "Important",
                      i.revised && "Revised",
                      i.done && "Complete",
                      i.due && fmt(i.due),
                      i.kind === "syncLog" && i.created && fmt(i.created),
                    ]
                )
                  .filter(Boolean)
                  .join(" · ") || label(i.kind)}
              </small>
            </div>
            {live && <em>Now</em>}
            {i.due && pending(i) && !progress(i)?.done && (
              <em className={overdue(i, +now) ? "red" : ""}>
                {remaining(i.due)}
              </em>
            )}
            <ChevronRight />
          </button>
        );
      })
    ) : (
      <p className="empty">{empty}</p>
    );
  }
  function panel(title: string, content: React.ReactNode, n?: number) {
    return (
      <section className="panel">
        <div className="between">
          <h2>{title}</h2>
          {n !== undefined && (
            <button className="link" onClick={() => go(n)}>
              View all <ArrowRight />
            </button>
          )}
        </div>
        {content}
      </section>
    );
  }
  function create(kind: Kind, name: string, defaults?: Partial<Item>) {
    return (
      <Button onClick={() => add(kind, defaults)}>
        <Plus />
        {name}
      </Button>
    );
  }
  function upload(category?: string) {
    return data.storage ? (
      <Button
        variant="outline"
        onClick={() =>
          add("personalFile", {
            subject: path[0],
            topic: path[1],
            category: category || path[2],
          })
        }
      >
        <Upload />
        Upload
      </Button>
    ) : (
      <small>
        {demo
          ? "Uploads are disabled in demo."
          : device
            ? "Device planners support notes and links."
            : "Private uploads need administrator setup."}
      </small>
    );
  }
  function tabs(options: string[]) {
    return (
      <div className="tabs">
        {options.map((s) => (
          <button
            className={filter === s ? "active" : ""}
            key={s}
            onClick={() => filterBy(s)}
          >
            {s}
          </button>
        ))}
      </div>
    );
  }
  function folders(names: string[], open: (s: string) => void) {
    return (
      <div className="folders">
        {names.map((s, n) => (
          <button key={s} onClick={() => open(s)}>
            <Folder className={"c" + (n % 4)} fill="currentColor" />
            <b>{s}</b>
          </button>
        ))}
      </div>
    );
  }
  const subjects = [
    ...new Set([
      ...courses.map((c) => c.title),
      ...drive.map((i) => i.subject || "General"),
    ]),
  ];
  const connection = (
    <button className="connection" onClick={() => go(2)}>
      {data.connected ? <CheckCircle2 /> : <CloudOff />}
      {data.connected
        ? data.status === "Synced"
          ? "Synced"
          : "Check sync"
        : "Classroom offline"}
    </button>
  );

  function driveView() {
    const scope = drive.filter(
      (i) =>
        !path.length ||
        ((i.subject || "General") === path[0] &&
          (!path[1] || (i.topic || "Unsorted") === path[1]) &&
          (!path[2] ||
            (i.kind === "folder" ? i.title : i.category || "Faculty Notes") ===
              path[2])),
    );
    const groups =
      path.length === 0
        ? subjects
        : path.length === 1
          ? [...new Set(scope.map((i) => i.topic || "Unsorted"))]
          : path.length === 2
            ? [
                ...new Set(
                  scope.map((i) =>
                    i.kind === "folder"
                      ? i.title
                      : i.category || "Faculty Notes",
                  ),
                ),
              ]
            : [];
    const visible = scope
      .filter(matches)
      .filter(
        (i) =>
          filter === "All" ||
          (filter === "Recent" && recent.includes(key(i))) ||
          (filter === "PDF" && i.mime === "application/pdf") ||
          (filter === "Images" && i.mime?.startsWith("image/")) ||
          (filter === "Classroom" && i.google) ||
          (filter === "Notes" && i.kind === "personalNote"),
      );
    if (filter === "Recent")
      visible.sort((a, b) => recent.indexOf(key(a)) - recent.indexOf(key(b)));
    else if (sort === "Name")
      visible.sort((a, b) => a.title.localeCompare(b.title));
    const defaults = {
      subject: path[0],
      topic: path[1],
      category: path[2] || "Personal Notes",
    };
    return (
      <>
        <div className="actions">
          {create("personalNote", "New note", defaults)}
          {create("folder", "New folder", defaults)}
          {create("course", "Subject")}
          {upload()}
          <Link
            className="link"
            href={
              "/nmiet#" + departmentId(profile?.department, profile?.semester)
            }
          >
            <BookOpen />
            NMIET documents
          </Link>
        </div>
        <section className="panel">
          <small>
            {[
              profile?.college,
              profile?.department,
              profile?.year,
              profile?.semester && "Semester " + profile.semester,
            ]
              .filter(Boolean)
              .join(" / ")}
          </small>
          <div className="actions">
            {["My Drive", ...path].map((s, n) => (
              <button
                className="link"
                key={n}
                onClick={() => route(path.slice(0, n))}
              >
                {s}
                <ChevronRight />
              </button>
            ))}
          </div>
          {!q &&
            filter === "All" &&
            folders(groups, (s) => route([...path, s]))}
          <div className="actions">
            <input
              aria-label="Find materials"
              placeholder="Search materials, faculty or topics"
              value={q}
              onChange={(e) => query(e.target.value)}
            />
            <select
              aria-label="Sort"
              value={sort}
              onChange={(e) => order(e.target.value)}
            >
              <option>Newest</option>
              <option>Name</option>
            </select>
            <button onClick={() => layout(!grid)} aria-label="Switch view">
              {grid ? <List /> : <LayoutGrid />}
            </button>
          </div>
          {tabs(["All", "PDF", "Images", "Notes", "Classroom", "Recent"])}
          <div className={grid ? "gridfiles" : ""}>
            {list(visible, "Add a note or connect Classroom to see materials.")}
          </div>
        </section>
      </>
    );
  }
  function calendar() {
    const parts = fmt(now, { year: "numeric", month: "numeric" }).split("/");
    const start = new Date(Number(parts[1]), Number(parts[0]) - 1 + month, 1);
    return (
      <section className="panel">
        <div className="between">
          <button aria-label="Previous month" onClick={() => shift(month - 1)}>
            <ChevronLeft />
          </button>
          <h2>
            {start.toLocaleString("en", { month: "long", year: "numeric" })}
          </h2>
          <button aria-label="Next month" onClick={() => shift(month + 1)}>
            <ChevronRight />
          </button>
        </div>
        <div className="actions calendar-key">
          <Button variant="outline" onClick={() => review()}>
            <FileUp />
            Upload timetable
          </Button>
          <span>Weekly classes</span>
          <span>Deadlines</span>
        </div>
        <div className="calendar">
          {days.map((d) => (
            <b key={d}>{d.slice(0, 3)}</b>
          ))}
          {Array.from(
            {
              length: new Date(
                start.getFullYear(),
                start.getMonth() + 1,
                0,
              ).getDate(),
            },
            (_, n) => {
              const date = new Date(
                start.getFullYear(),
                start.getMonth(),
                n + 1,
              );
              const dateKey = date.toLocaleDateString("en-US");
              const stamp = (d: string | Date) =>
                new Date(d).toLocaleDateString("en-US", { timeZone: zone });
              return (
                <div
                  key={n}
                  className={stamp(now) === dateKey ? "live" : ""}
                  style={
                    n ? {} : { gridColumnStart: ((date.getDay() + 6) % 7) + 1 }
                  }
                >
                  {n + 1}
                  {sessions
                    .filter((i) => sameDay(i, date))
                    .map((i) => (
                      <button
                        className="class-event"
                        key={i.id}
                        title={[i.title, i.start + "–" + i.end, i.room]
                          .filter(Boolean)
                          .join(" · ")}
                        onClick={() => detail(i)}
                      >
                        <time>{i.start}</time> {i.title}
                      </button>
                    ))}
                  {tasks
                    .filter((t) => t.due && stamp(t.due) === dateKey)
                    .map((t) => (
                      <button key={t.id} onClick={() => detail(t)}>
                        {t.title}
                      </button>
                    ))}
                </div>
              );
            },
          )}
        </div>
      </section>
    );
  }
  function content() {
    switch (page) {
      case 0:
        return (
          <>
            <section className="welcome">
              <div>
                <small>
                  {fmt(now, { weekday: "long", month: "long", day: "numeric" })}{" "}
                  · {fmt(now, { hour: "numeric", minute: "2-digit" })}
                </small>
                <h1>
                  Good{" "}
                  {time < "12"
                    ? "morning"
                    : time < "17"
                      ? "afternoon"
                      : "evening"}
                  , {profile?.title.split(" ")[0] || "student"}!
                </h1>
                <p>
                  {today.length} sessions today · {todo.length} pending
                  assignments
                </p>
                {create("assignment", "Add assignment")}
              </div>
              <Campus />
            </section>
            <div className="columns">
              <div>
                {panel(
                  "Today’s timetable",
                  <>
                    {next && (
                      <p>
                        Next at {next.start} ·{" "}
                        {Number(next.start!.slice(0, 2)) * 60 +
                          Number(next.start!.slice(3)) -
                          Number(time.slice(0, 2)) * 60 -
                          Number(time.slice(3))}{" "}
                        min
                      </p>
                    )}
                    {list(today, "No sessions scheduled for today.")}
                    {practical && (
                      <small>
                        Practical · {practical.title} at {practical.start}
                      </small>
                    )}
                  </>,
                  4,
                )}
                {panel(
                  "Subject folders",
                  subjects.length
                    ? folders(subjects, (s) => {
                        go(1);
                        route([s]);
                      })
                    : create("course", "Add a subject"),
                  1,
                )}
                {panel(
                  "Latest materials",
                  list(
                    drive.filter((i) => i.google).slice(0, 4),
                    "New Classroom materials will appear here.",
                  ),
                  1,
                )}
              </div>
              <div>
                {panel(
                  "Upcoming deadlines",
                  list(todo.slice(0, 4), "No pending work."),
                  3,
                )}
                {panel(
                  "Semester progress",
                  topics.length ? (
                    <>
                      <progress value={percent(topics)} max={100} />
                      <small>
                        {percent(topics)}% complete ·{" "}
                        {topics.filter((t) => t.done).length} of {topics.length}{" "}
                        topics
                      </small>
                    </>
                  ) : (
                    <p>Add topics to track your progress.</p>
                  ),
                  5,
                )}
                {panel(
                  "Classroom",
                  <>
                    {connection}
                    <small>
                      Last sync · {data.last ? fmt(data.last) : "Never"}
                    </small>
                    {list(news.slice(0, 3), "No announcements yet.")}
                  </>,
                  2,
                )}
              </div>
            </div>
          </>
        );
      case 1:
        return driveView();
      case 2:
        return (
          <>
            {panel(
              "Google Classroom",
              <>
                <p>
                  {data.status || "Not connected"} · Last successful sync{" "}
                  {data.last ? fmt(data.last) : "never"}
                </p>
                <p>
                  Read your enrolled courses, materials, posts, deadlines and
                  your own grades. Offline access lets Semester refresh these in
                  the background. Select the Google account you signed in with.
                </p>
                {data.connected ? (
                  <div className="actions">
                    {syncButton}
                    <label>
                      <input
                        type="checkbox"
                        checked={!!data.archived}
                        onChange={(e) => sync(e.target.checked)}
                      />{" "}
                      Include archived courses
                    </label>
                    <Button
                      variant="outline"
                      onClick={() => erase("disconnect")}
                    >
                      Disconnect Classroom
                    </Button>
                  </div>
                ) : data.classroom ? (
                  <Button
                    onClick={() =>
                      run(async () => {
                        location.assign(
                          (await request("classroom/connect", "POST")).url,
                        );
                      })
                    }
                  >
                    Connect Google Classroom
                  </Button>
                ) : (
                  <p>
                    {demo
                      ? "Classroom is disabled in this local example."
                      : device
                        ? "This planner stays in your browser. Classroom requires a Google account and a connected workspace."
                        : "Classroom needs administrator configuration."}
                  </p>
                )}
                <p>
                  For manual study, add subjects in Academic Drive and deadlines
                  in Assignments.
                </p>
              </>,
            )}
            {panel(
              "Enrolled courses",
              list(
                courses.filter((i) => i.google),
                "No courses imported.",
              ),
            )}
            {panel("Announcements", list(news))}
            {panel("Sync history", list(of("syncLog").slice(0, 10)))}
          </>
        );
      case 3:
        return (
          <>
            {create("assignment", "Add assignment")}
            <section className="panel">
              {tabs([
                "All",
                "Pending",
                "Overdue",
                "Submitted",
                "Returned",
                "Completed",
              ])}
              {list(
                tasks.filter(
                  (i) =>
                    filter === "All" ||
                    (filter === "Pending" && todo.some((t) => t.id === i.id)) ||
                    (filter === "Overdue" &&
                      todo.some((t) => t.id === i.id) &&
                      overdue(i, +now)) ||
                    (filter === "Submitted" && i.status === "TURNED_IN") ||
                    (filter === "Returned" && i.status === "RETURNED") ||
                    (filter === "Completed" && (i.done || progress(i)?.done)),
                ),
                "No assignments in this view.",
              )}
            </section>
          </>
        );
      case 4:
        return (
          <>
            <div className="actions">
              {create("timetableSession", "Add session")}
              <Button onClick={() => review()}>
                <FileUp />
                Upload timetable
              </Button>
            </div>
            <p className="schedule-note">
              Import a PDF, photo or CSV to create weekly classes. Check your
              times before adding them to Calendar.
            </p>
            {tabs(["All", ...days])}
            {days
              .filter((d) => filter === "All" || filter === d)
              .map((d) => (
                <div key={d}>
                  {panel(
                    d,
                    list(
                      sessions.filter((i) => i.day === d),
                      "No sessions.",
                    ),
                  )}
                </div>
              ))}
            {panel(
              "Schedule documents",
              list(files.filter((i) => i.category === "Timetable")),
            )}
            {sessions.length !== of("timetableSession").length &&
              panel(
                "Other divisions or batches",
                list(
                  of("timetableSession").filter((i) => !sessions.includes(i)),
                ),
              )}
          </>
        );
      case 5:
        return (
          <>
            <div className="actions">
              {create("course", "Subject")}
              {create("syllabusUnit", "Unit")}
              {create("syllabusTopic", "Topic")}
              {upload("Syllabus")}
            </div>
            {panel(
              "Semester progress",
              <>
                <progress value={percent(topics)} max={100} />
                <small>
                  {percent(topics)}% complete ·{" "}
                  {topics.filter((t) => t.revised).length} revised ·{" "}
                  {topics.filter((t) => t.important).length} important
                </small>
              </>,
            )}
            {[
              ...new Set([
                ...of("syllabusUnit").map((i) => i.title),
                ...topics.map((i) => i.topic || "Unsorted"),
              ]),
            ].map((u) => {
              const a = topics.filter((t) => (t.topic || "Unsorted") === u);
              return (
                <div key={u}>
                  {panel(
                    u + " · " + percent(a) + "%",
                    <>
                      {list([
                        ...of("syllabusUnit").filter((t) => t.title === u),
                        ...a,
                      ])}
                      {create("syllabusTopic", "Topic", { topic: u })}
                    </>,
                  )}
                </div>
              );
            })}
            {panel("Subjects", list(courses, "Add a subject to get started."))}
            {panel(
              "Syllabus files",
              list(files.filter((i) => i.category === "Syllabus")),
            )}
          </>
        );
      case 6:
        return (
          <>
            <StudentHelp />
            {data.ai && <Tutor files={files} />}
          </>
        );
      case 7:
        return calendar();
      case 8:
        return panel(
          "Saved materials",
          list(
            rows.filter(favourite),
            "Open a resource and select the star to save it.",
          ),
        );
      default:
        return (
          <>
            {panel(
              "Academic profile",
              <>
                {profile ? (
                  <>
                    <h3>{profile.title}</h3>
                    <p>
                      {[
                        profile.college,
                        profile.department,
                        profile.degree,
                        profile.year,
                        profile.semester && "Semester " + profile.semester,
                        profile.division,
                        profile.batch,
                        profile.zone,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </>
                ) : (
                  <p>Complete your profile to organise your workspace.</p>
                )}
                <div className="actions">
                  {create(
                    "academicProfile",
                    profile ? "Edit profile" : "Set up profile",
                    profile,
                  )}
                  {!profile && (
                    <Button
                      variant="outline"
                      onClick={() =>
                        add("academicProfile", { ...example, title: "" })
                      }
                    >
                      Use NMIET profile
                    </Button>
                  )}
                </div>
              </>,
            )}
            {panel(
              "Account & privacy",
              <>
                <div className="actions">
                  <Button
                    variant="outline"
                    onClick={() => {
                      const a = document.createElement("a");
                      a.href = URL.createObjectURL(
                        new Blob([JSON.stringify(rows, null, 2)], {
                          type: "application/json",
                        }),
                      );
                      a.download = "semester.json";
                      a.click();
                      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
                    }}
                  >
                    Export records
                  </Button>
                  <InstallButton />
                  <Button variant="outline" onClick={leave}>
                    {demo ? "Leave demo" : device ? "Back to home" : "Sign out"}
                  </Button>
                  {device && (
                    <button
                      className="red"
                      onClick={() => {
                        if (
                          confirm(
                            "Permanently remove this planner from this browser?",
                          )
                        ) {
                          localStorage.removeItem("semester.planner");
                          leave();
                        }
                      }}
                    >
                      Clear device planner
                    </button>
                  )}
                  {!offline && (
                    <button className="red" onClick={() => erase("account")}>
                      Delete account
                    </button>
                  )}
                </div>
                <footer>
                  {["Privacy policy", "Terms of service"].map((t) => (
                    <button key={t} onClick={() => show(t)}>
                      {t}
                    </button>
                  ))}
                </footer>
              </>,
            )}
          </>
        );
    }
  }

  function details(i: Item) {
    const star = favourite(i),
      study = progress(i),
      linked = rows
        .filter(
          (x) =>
            x.parent === i.id ||
            (x.topic === i.title && x.id !== i.id && x.subject === i.subject),
        )
        .filter(
          (x) => x.kind !== "courseMembership" && x.kind !== "submission",
        );
    const suggested =
      i.google && ["material", "attachment"].includes(i.kind)
        ? suggestTopic(i, topics)
        : undefined;
    const change = (patch: Partial<Item>) =>
      run(() => commit({ ...i, ...patch }));
    const toggleDone = () =>
      i.google
        ? run(() =>
            commit({
              kind: "studyProgress",
              title: "Local completion",
              parent: key(i),
              id: study?.id || crypto.randomUUID(),
              ...study,
              done: !study?.done,
            }),
          )
        : change({ done: !i.done });
    return (
      <>
        <small>
          {i.google ? "Google Classroom" : "Personal"} · {label(i.kind)}
        </small>
        <h2>{i.title}</h2>
        {i.kind === "timetableSession" && (
          <p>
            Every {i.day} · {i.start}–{i.end} {i.room && " · " + i.room}
          </p>
        )}
        <p>
          {[
            i.subject,
            i.topic,
            i.category,
            i.faculty,
            i.day,
            i.start,
            i.end,
            i.room,
            study?.priority || i.priority,
            i.due && fmt(i.due),
            i.status,
            i.grade !== undefined && "Grade " + i.grade,
            i.size && i.size + " bytes",
            i.created && fmt(i.created),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <p className="pre">{i.text}</p>
        {i.url?.startsWith("https://") && (
          <a
            className="link"
            target="_blank"
            rel="noopener noreferrer"
            href={i.url}
          >
            {i.kind === "attachment" ? "Open resource" : "Open in Classroom"}{" "}
            <ExternalLink />
          </a>
        )}
        {i.kind === "personalFile" && (
          <>
            {i.category === "Timetable" && (
              <Button
                onClick={() =>
                  run(async () => {
                    const r = await fetch(
                      "/api/files?id=" + encodeURIComponent(i.id),
                    );
                    if (!r.ok) throw Error("File unavailable");
                    review(
                      new File([await r.blob()], i.title, { type: i.mime }),
                    );
                  })
                }
              >
                Analyse timetable
              </Button>
            )}
            <iframe title="Preview" src={"/api/files?id=" + i.id} />
            <a className="link" href={"/api/files?download&id=" + i.id}>
              Download
            </a>
          </>
        )}
        <div className="actions">
          <button
            aria-label="Toggle favourite"
            onClick={() =>
              star
                ? run(async () => {
                    if (offline) local(rows.filter((r) => r !== star));
                    else {
                      await request("workspace", "DELETE", star);
                      update(await request("workspace"));
                    }
                    show("");
                  })
                : run(() =>
                    commit({
                      kind: "favourite",
                      id: crypto.randomUUID(),
                      parent: key(i),
                      title: "Favourite",
                    }),
                  )
            }
          >
            <Star fill={star ? "#ffbd39" : "none"} />
          </button>
          {["assignment", "syllabusTopic"].includes(i.kind) && (
            <Button onClick={toggleDone}>
              {study?.done || i.done ? "Reopen" : "Complete"} locally
            </Button>
          )}
          {i.kind === "syllabusTopic" && (
            <>
              <Button
                variant="outline"
                onClick={() => change({ revised: !i.revised })}
              >
                {i.revised ? "Revised ✓" : "Mark revised"}
              </Button>
              <Button
                variant="outline"
                onClick={() => change({ important: !i.important })}
              >
                {i.important ? "Important ✓" : "Mark important"}
              </Button>
              {create("personalNote", "Link note", {
                topic: i.title,
                subject: i.subject,
              })}
            </>
          )}
          {!i.google && i.kind !== "personalFile" && i.kind !== "syncLog" && (
            <Button variant="outline" onClick={() => show("edit")}>
              Edit
            </Button>
          )}
          {!i.google && (
            <button className="red" onClick={() => erase(i.kind, i.id)}>
              Delete
            </button>
          )}
        </div>
        {i.google &&
          ["assignment", "material", "attachment"].includes(i.kind) && (
            <>
              {suggested && !study?.topic && (
                <p>Suggested syllabus topic · {suggested.title}</p>
              )}
              <Button
                variant="outline"
                onClick={() =>
                  add("studyProgress", {
                    ...study,
                    id: study?.id || crypto.randomUUID(),
                    parent: key(i),
                    title: i.title,
                    topic: study?.topic || suggested?.title || i.topic,
                  })
                }
              >
                {i.kind === "assignment"
                  ? "Personal reminders & checklist"
                  : "Organise material"}
              </Button>
            </>
          )}
        {(study?.checklist || i.checklist)?.map((c, n) => (
          <label key={n}>
            <input
              type="checkbox"
              checked={c.done}
              onChange={() => {
                const source = study || i;
                void run(() =>
                  commit({
                    ...source,
                    checklist: source.checklist!.map((v, j) =>
                      j === n ? { ...v, done: !v.done } : v,
                    ),
                  }),
                );
              }}
            />{" "}
            {c.title}
          </label>
        ))}
        {i.kind === "syllabusTopic" && i.category && (
          <p>Exam preparation · {i.category}</p>
        )}
        {linked.length > 0 &&
          list(linked.filter((x) => x.kind !== "submission"))}
      </>
    );
  }
  return (
    <div className={"app " + (dark ? "dark" : "")}>
      {menu && (
        <button
          className="veil"
          aria-label="Close navigation"
          onClick={() => toggle(false)}
        />
      )}
      <aside className={menu ? "sidebar open" : "sidebar"}>
        <Brand />
        <small>WORKSPACE</small>
        {nav.map((s, n) => {
          const Icon = icons[n];
          return (
            <button
              key={s}
              className={n === page ? "active" : ""}
              onClick={() => go(n)}
            >
              <Icon />
              {s}
            </button>
          );
        })}
        <button className="leave" onClick={leave}>
          <LogOut />
          {demo ? "Leave demo" : device ? "Back to home" : "Sign out"}
        </button>
      </aside>
      <div className="body">
        <header>
          <button
            className="mobile"
            aria-label="Open navigation"
            onClick={() => toggle(true)}
          >
            <Menu />
          </button>
          <strong>{nav[page]}</strong>
          <button
            className="search"
            onClick={() => {
              query("");
              show("Search");
            }}
          >
            <Search />
            <span>Search workspace</span>
            <kbd>Ctrl K</kbd>
          </button>
          {demo ? <em>Demo</em> : device ? <em>Device</em> : connection}
          {themeButton}
          <button
            aria-label="Notifications"
            onClick={() => show("Notifications")}
          >
            <Bell />
            {notes.length > 0 && <sup>{notes.length}</sup>}
          </button>
          <button className="avatar" aria-label="Profile" onClick={() => go(9)}>
            {profile?.title[0]?.toUpperCase() || "S"}
          </button>
        </header>
        <main key={page}>
          {alerts}
          {page !== 0 && <h1>{nav[page]}</h1>}
          {content()}
        </main>
      </div>
      {modal &&
        (["Privacy policy", "Terms of service"].includes(modal) ? (
          legal
        ) : (
          <Modal close={() => show("")}>
            {modal === "import" ? (
              <Importer
                file={source}
                sessions={sessions}
                save={importLessons}
              />
            ) : modal === "edit" && focus ? (
              <Editor initial={focus} rows={rows} save={commit} zone={zone} />
            ) : modal === "detail" && focus ? (
              details(focus)
            ) : modal === "Search" ? (
              <>
                <h2>Search workspace</h2>
                <input
                  autoFocus
                  placeholder="Search subjects, files and more"
                  value={q}
                  onChange={(e) => query(e.target.value)}
                />
                {list(
                  rows.filter(
                    (r) =>
                      ![
                        "academicProfile",
                        "institution",
                        "semester",
                        "department",
                        "courseMembership",
                        "favourite",
                        "studyProgress",
                        "submission",
                        "syncLog",
                      ].includes(r.kind) && matches(r),
                  ),
                  "No matches.",
                )}
              </>
            ) : (
              <>
                <h2>Notifications</h2>
                {list(notes, "No reminders or announcements.")}
              </>
            )}
          </Modal>
        ))}
    </div>
  );
}
