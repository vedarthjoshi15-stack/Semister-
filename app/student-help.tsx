import { useState } from "react";
import { Copy, ArrowUpRight, MessageCircleQuestion } from "lucide-react";
import { guides } from "@/lib/help";
const labels = {
  signin: "I can’t sign in",
  classroom: "My Classroom courses are missing",
  timetable: "How do I import my timetable?",
  files: "Where can I find notes and syllabi?",
  install: "How do I install Semester?",
  privacy: "How is my data stored?",
};
const url = "https://semester-vyoma.vercel.app/mcp";
export function StudentHelp() {
  const [status, set] = useState("");
  return (
    <div className="support">
      <section className="panel">
        <MessageCircleQuestion />
        <h2>Student help</h2>
        {Object.entries(labels).map(([key, label]) => (
          <details key={key}>
            <summary>{label}</summary>
            <p>{guides[key as keyof typeof guides]}</p>
          </details>
        ))}
      </section>
      <section className="panel">
        <small>CHATGPT · READ ONLY</small>
        <h2>Ask about Semester</h2>
        <p>
          Connect Semester to ChatGPT to troubleshoot a sync issue, find a
          public NMIET syllabus or check a timetable for clashes.
        </p>
        <a className="link" href="/semester.zip" download>
          Download Semester plugin (.zip)
        </a>
        <p>
          In ChatGPT Plugins, choose <strong>+ → Add custom MCP server</strong>,
          then <strong>Upload plugin archive</strong>. Select the ZIP without
          extracting it. Review the three tools before connecting.
        </p>
        <h3>Manual setup</h3>
        <ol>
          <li>Name the server Semester and paste the URL below.</li>
          <li>
            Under <strong>Authentication</strong> on the left, change OAuth to
            <strong> No authentication</strong> (None). Leave advanced OAuth
            settings closed. You don’t need a client ID or secret.
          </li>
          <li>
            Read the warning. If you agree, check the box and select
            <strong> Create as a plugin</strong>.
          </li>
        </ol>
        <button
          className="link"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              set("Copied");
            } catch {
              set("Select and copy the address manually");
            }
          }}
        >
          <Copy />
          Copy server URL
        </button>
        <code>{url}</code>
        <span role="status">{status}</span>
        <p>Try “Find the third-year Computer Engineering syllabus at NMIET.”</p>
        <a
          className="link"
          href="https://chatgpt.com/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Open ChatGPT <ArrowUpRight />
        </a>
        <p>
          Only share non-sensitive text. The server has no access to private
          coursework, grades, files or login details.
        </p>
      </section>
    </div>
  );
}
