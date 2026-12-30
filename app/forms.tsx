import { programmes } from "@/lib/nmiet";
import { useRef, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { days } from "@/lib/demo";
import { type Item, type Kind, writable } from "@/lib/model";
import { X, Send } from "lucide-react";
export const categories = [
  "Faculty Notes",
  "Presentations",
  "Assignments",
  "Practical Journals",
  "Question Banks",
  "Previous Year Papers",
  "Reference Books",
  "Videos",
  "Personal Notes",
  "Syllabus",
  "Timetable",
];
export const label = (s: string) =>
  s.replace(/([A-Z])/g, " $1").replace(/^./, (v) => v.toUpperCase());
export function Modal({
  close,
  children,
}: {
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={close}>
      <button className="close" aria-label="Close" onClick={close}>
        <X />
      </button>
      {children}
    </dialog>
  );
}
export async function request(path: string, method = "GET", data?: unknown) {
  const r = await fetch("/api/" + path, {
    method,
    ...(data instanceof FormData
      ? { body: data }
      : data
        ? {
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          }
        : {}),
  });
  const json = await r.json();
  if (!r.ok) throw Error(json.error || "Request failed");
  return json;
}
export function Editor({
  initial: i,
  rows,
  save,
  zone,
}: {
  initial: Item;
  rows: Item[];
  save: (v: Item, file?: FormData) => Promise<void>;
  zone: string;
}) {
  const [error, set] = useState(""),
    [busy, wait] = useState(false);
  const k = i.kind,
    file = k === "personalFile",
    profile = k === "academicProfile",
    personal = k === "studyProgress",
    assignment =
      k === "assignment" || (personal && !!i.parent?.startsWith("assignment:")),
    schedule = k === "timetableSession";
  function field(
    name: keyof Item,
    title = label(name),
    type = "text",
    required = false,
    choices?: string[],
  ) {
    const v = String(
      i[name] ??
        (name === "zone"
          ? zone
          : name === "category" && k === "personalNote"
            ? "Personal Notes"
            : ""),
    );
    const value =
      type === "datetime-local" && v
        ? new Date(Date.parse(v) - new Date(v).getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 16)
        : v;
    return (
      <label key={name}>
        {title}
        {required ? " *" : ""}
        {choices ? (
          <select name={name} defaultValue={v || choices[0]}>
            {choices.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        ) : (
          <input
            name={name}
            type={type}
            defaultValue={value}
            required={required}
            maxLength={220}
            list={type === "text" ? name : undefined}
          />
        )}
      </label>
    );
  }
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        wait(true);
        const form = new FormData(e.currentTarget);
        try {
          if (file) {
            await save(i, form);
            return;
          }
          const data = Object.fromEntries(form);
          for (const key of ["due", "reminder"])
            if (key in data) {
              if (data[key])
                data[key] = new Date(String(data[key])).toISOString();
              else delete data[key];
            }
          if (!data.url) delete data.url;
          const result = writable.safeParse({
            ...i,
            url: undefined,
            due: undefined,
            reminder: undefined,
            ...data,
            checklist: assignment
              ? String(data.checklist)
                  .split("\n")
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .map((title) => ({
                    title,
                    done:
                      i.checklist?.find((c) => c.title === title)?.done ||
                      false,
                  }))
              : undefined,
          });
          if (!result.success)
            throw Error(
              "Check your time zone, start and end times, or field lengths.",
            );
          await save(result.data);
        } catch (e) {
          set((e as Error).message);
        } finally {
          wait(false);
        }
      }}
    >
      <h2>
        {profile
          ? "Academic profile"
          : file
            ? "Upload file"
            : (i.title ? "Edit " : "Add ") + label(k).toLowerCase()}
      </h2>
      {profile && (
        <p>
          These details organise your workspace. They never grant course access.
        </p>
      )}
      {file ? (
        <label>
          PDF, PNG or JPEG · 4 MB maximum
          <input
            type="file"
            name="file"
            required
            accept=".pdf,.png,.jpg,.jpeg"
          />
        </label>
      ) : (
        field(
          "title",
          profile ? "Full name" : k === "course" ? "Subject name" : "Title",
          "text",
          true,
        )
      )}
      <div className="fields">
        {profile ? (
          <>
            {field("college", "College or university", "text", true)}
            {field("department", "Department", "text", true)}
            {field("degree", "Degree & year", "text", true)}
            {field("year", "Academic year", "text", true)}
            {field("semester", "Semester", "text", true)}
            {field("division")}
            {field("batch", "Practical batch")}
            {field("zone", "Time zone", "text", true)}
          </>
        ) : (
          <>
            {k !== "course" && field("subject")}
            {(file ||
              (personal && !assignment) ||
              ["personalNote", "syllabusTopic", "folder"].includes(k)) &&
              field("topic", "Unit or topic")}
            {(file || (personal && !assignment) || k === "personalNote") && (
              <>
                {field(
                  "category",
                  "Category",
                  "text",
                  false,
                  categories.concat(
                    rows.filter((r) => r.kind === "folder").map((r) => r.title),
                  ),
                )}
                {field("faculty")}
              </>
            )}
            {k === "syllabusTopic" &&
              field("category", "Exam preparation", "text", false, [
                "Not started",
                "Studying",
                "Ready",
              ])}
            {assignment && (
              <>
                {field("priority", "Priority", "text", false, [
                  "Medium",
                  "High",
                  "Low",
                ])}
                {!personal &&
                  field("due", "Deadline · device time", "datetime-local")}
                {field("reminder", "Reminder · device time", "datetime-local")}
              </>
            )}
            {schedule && (
              <>
                {field("day", "Weekday", "text", true, days)}
                {field("category", "Type", "text", true, [
                  "Lecture",
                  "Practical",
                  "Break",
                ])}
                {field("start", "Start", "time", true)}
                {field("end", "End", "time", true)}
                {field("faculty")}
                {field("room", "Room or lab")}
                {field("division")}
                {field("batch")}
              </>
            )}
          </>
        )}
      </div>
      {!profile && !file && !personal && (
        <label>
          Notes
          <textarea name="text" defaultValue={i.text} maxLength={20000} />
        </label>
      )}
      {((assignment && !personal) || k === "personalNote") &&
        field("url", "Resource link (HTTPS)", "url")}
      {assignment && (
        <label>
          Checklist · one task per line
          <textarea
            name="checklist"
            defaultValue={i.checklist?.map((c) => c.title).join("\n")}
          />
        </label>
      )}
      <datalist id="college">
        <option value="NMIET" />
      </datalist>
      <datalist id="department">
        {programmes.map(([id, p]) => (
          <option key={id} value={p.name} />
        ))}
      </datalist>
      <datalist id="subject">
        {rows
          .filter((r) => r.kind === "course")
          .map((r) => (
            <option key={r.id}>{r.title}</option>
          ))}
      </datalist>
      <datalist id="topic">
        {rows
          .filter((r) =>
            ["classroomTopic", "syllabusUnit", "syllabusTopic"].includes(
              r.kind,
            ),
          )
          .map((r) => (
            <option key={r.id}>{r.title}</option>
          ))}
      </datalist>
      <datalist id="zone">
        {Intl.supportedValuesOf("timeZone").map((z) => (
          <option key={z}>{z}</option>
        ))}
      </datalist>
      {error && <p role="alert">{error}</p>}
      <Button disabled={busy}>
        {busy ? "Saving…" : file ? "Upload" : "Save changes"}
      </Button>
    </form>
  );
}
export function Tutor({ files }: { files: Item[] }) {
  const [answer, set] = useState(""),
    [busy, wait] = useState(false);
  return (
    <form
      className="panel"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        wait(true);
        try {
          set(
            (
              await request("ai", "POST", {
                prompt: [
                  f.get("mode"),
                  f.get("prompt"),
                  "Respond in " + f.get("language"),
                ].join("\n"),
                files: f.getAll("files"),
                consent: f.has("consent"),
              })
            ).answer,
          );
        } catch (err) {
          set((err as Error).message);
        } finally {
          wait(false);
        }
      }}
    >
      <h2>Study with Gemini</h2>
      <div className="fields">
        <label>
          Task
          <select name="mode">
            {[
              "Ask a question",
              "Summarise",
              "Explain a concept",
              "Revision notes",
              "Practice questions",
              "MCQs",
              "Flashcards",
              "Explain a programme",
              "Viva questions",
              "Study plan",
              "Compare documents",
            ].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Language
          <select name="language">
            <option>English</option>
            <option>Hindi</option>
            <option>Marathi</option>
          </select>
        </label>
      </div>
      <label>
        Question or instructions
        <textarea name="prompt" required maxLength={3500} />
      </label>
      {files.length > 0 && (
        <>
          <p>Choose up to two personal files</p>
          {files.map((i) => (
            <label key={i.id}>
              <input type="checkbox" name="files" value={i.id} /> {i.title}
            </label>
          ))}
          <label>
            <input type="checkbox" name="consent" /> Send the selected files to
            Gemini for this request (may pass through Vercel AI Gateway)
          </label>
        </>
      )}
      <Button disabled={busy}>
        <Send />
        {busy ? "Thinking…" : "Ask Gemini"}
      </Button>
      <p className="pre">{answer}</p>
    </form>
  );
}
export type Create = (kind: Kind, defaults?: Partial<Item>) => void;
