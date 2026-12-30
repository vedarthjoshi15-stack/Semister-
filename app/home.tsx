import Link from "next/link";
import { InstallButton } from "./pwa";
import { useState } from "react";
import { Campus } from "./campus";
import {
  ArrowRight,
  CalendarDays,
  BookOpen,
  Check,
  ChevronDown,
  CirclePlay,
  Laptop,
  ListChecks,
  FolderOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "./forms";
import { signIn } from "next-auth/react";
import "./home.css";

const tools = [
  {
    icon: CalendarDays,
    name: "Timetable",
    heading: "See your day at a glance",
    text: "Upload a timetable, check the classes we find and add them to your calendar. See what’s happening now and where to go next.",
    page: 4,
    rows: [
      ["09:00", "Data Structures", "Room 301"],
      ["10:00", "Operating Systems", "Room 302"],
      ["11:15", "Computer Networks", "Lab 2"],
    ],
  },
  {
    icon: ListChecks,
    name: "Assignments",
    heading: "Make deadlines manageable",
    text: "Break assignments into smaller steps, set priorities and review due dates on your calendar. Checking off a task never submits it to Classroom.",
    page: 3,
    rows: [
      ["Today", "Binary search tree", "High"],
      ["Wed", "CPU scheduling", "Medium"],
      ["Fri", "Subnetting exercise", "Medium"],
    ],
  },
  {
    icon: FolderOpen,
    name: "Academic Drive",
    heading: "Find the right notes faster",
    text: "Organise notes and links by subject and unit. Star your favourites or press Ctrl or Cmd + K to search your workspace.",
    page: 1,
    rows: [
      ["01", "Tree traversal", "Data Structures"],
      ["02", "Process lifecycle", "Operating Systems"],
      ["03", "OSI model", "Networks"],
    ],
  },
  {
    icon: BookOpen,
    name: "Syllabus",
    heading: "Keep track of revision",
    text: "Turn units into study topics, highlight important concepts and record what you’ve revised before each exam.",
    page: 5,
    rows: [
      ["01", "Tree traversal", "Complete"],
      ["02", "Processes and threads", "Studying"],
      ["03", "Network layers", "To study"],
    ],
  },
];
export function Home({
  configured,
  brand,
  open,
  saved,
}: {
  configured: boolean;
  brand: React.ReactNode;
  open: (demo: boolean, page?: number) => void;
  saved: boolean;
}) {
  const [active, set] = useState(0),
    [dialog, show] = useState(false);
  const selected = tools[active];
  const start = saved ? "Open my planner" : "Start planning";
  const account = () =>
    configured ? void signIn("google", { callbackUrl: "/" }) : show(true);
  return (
    <main className="homepage">
      <nav aria-label="Main">
        <a href="#home">{brand}</a>
        <div>
          <a href="#features">Features</a>
          <button onClick={() => open(true)}>Live demo</button>
          <Link href="/nmiet">NMIET</Link>
          <a href="#faq">FAQ</a>
        </div>
        <Button onClick={account} variant="outline">
          {configured ? "Sign in with Google" : "Device access"} <ArrowRight />
        </Button>
      </nav>
      <section className="launch" id="home">
        <Campus />
        <div>
          <small className="eyebrow">
            <span /> THE STUDENT WORKSPACE
          </small>
          <h1>
            Your semester,
            <br />
            <i>simplified.</i>
          </h1>
          <p>
            Turn a timetable into a weekly plan, sync Google Classroom and keep
            every deadline in sight.
          </p>
          <div className="start">
            <Button onClick={() => open(false)}>
              {start}
              <ArrowRight />
            </Button>
            <Button variant="outline" onClick={() => open(true)}>
              <CirclePlay />
              Explore demo
            </Button>
          </div>
        </div>
      </section>
      <div className="quick-access">
        <Link href="/nmiet" className="link">
          <BookOpen /> NMIET documents
        </Link>
        <InstallButton />
      </div>
      <section id="features" className="tour">
        <small>THE STUDENT TOOLKIT</small>
        <h2>From the first lecture to finals</h2>
        <div className="choices">
          {tools.map(({ icon: Icon, name }, n) => (
            <button
              key={name}
              aria-pressed={n === active}
              onClick={() => set(n)}
            >
              <Icon />
              {name}
            </button>
          ))}
        </div>
        <div className="tourbody" key={selected.name}>
          <div>
            <h3>{selected.heading}</h3>
            <p>{selected.text}</p>
            <button className="link" onClick={() => open(true, selected.page)}>
              Try {selected.name} <ArrowRight />
            </button>
          </div>
          <div className="sample">
            <b>{selected.name}</b>
            <small>EXAMPLE</small>
            {selected.rows.map(([when, subject, detail]) => (
              <div key={subject}>
                <strong>{when}</strong>
                <b>{subject}</b>
                <span>{detail}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section id="faq">
        <h2>Common questions</h2>
        {[
          [
            "Can I use Semester without signing in?",
            "Yes. Start planning saves your work in this browser on this device. Anyone using this browser profile can see it. Use Settings to export your records before clearing browser data. The demo is separate and resets when you leave.",
          ],
          [
            "How does Google Classroom work?",
            configured
              ? "Sign in with Google, then connect Classroom with the same account. Grant read-only access to import courses, posts, materials and your own assignments and grades."
              : "Google sign-in and Classroom are currently unavailable. You can still plan classes, save notes and manage assignments on this device.",
          ],
          [
            "Can I use my own college and timetable?",
            "Yes. You can enter your college, department, semester, division and practical batch in Settings. Only the demo starts with an example timetable.",
          ],
        ].map(([title, description]) => (
          <details key={title}>
            <summary>
              {title}
              <ChevronDown />
            </summary>
            <p>{description}</p>
          </details>
        ))}
      </section>
      <footer>
        {brand}
        <a href="/privacy">Privacy policy</a>
        <a href="/terms">Terms of service</a>
      </footer>
      {dialog && (
        <Modal close={() => show(false)}>
          <Laptop size={32} />
          <h2>Use Semester on this device</h2>
          <p>
            Google sign-in is currently unavailable. Your planner stays in this
            browser. Use a personal device and export your records before
            clearing browser data.
          </p>
          <Button onClick={() => open(false)}>
            <Check />
            {start}
          </Button>
        </Modal>
      )}
    </main>
  );
}
