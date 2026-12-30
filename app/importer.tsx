import { useEffectEvent, useEffect, useRef, useState } from "react";
import { days } from "@/lib/demo";
import { lesson, parseSchedule, signature, type Lesson } from "@/lib/schedule";
import type { Item } from "@/lib/model";
import { Button } from "@/components/ui/button";
import { FileUp, Trash2 } from "lucide-react";
const sample =
  "Day,Start,End,Subject,Room\nMonday,09:00,10:00,Data Structures,301\nTuesday,14:00,15:30,Networks Lab,Lab 2";
export function Importer({
  file,
  sessions,
  save,
}: {
  file?: File;
  sessions: Item[];
  save: (items: Lesson[]) => Promise<void>;
}) {
  const [text, edit] = useState(""),
    [busy, wait] = useState(""),
    [error, warn] = useState(""),
    [rows, set] = useState<Lesson[]>([]),
    [skipped, skip] = useState(0);
  const started = useRef(false);
  function preview(input: string) {
    const parsed = parseSchedule(input);
    edit(input);
    skip(parsed.skipped);
    set(parsed.rows.slice(0, 100));
    warn(
      parsed.rows.length > 100
        ? "Only the first 100 classes are shown."
        : parsed.rows.length
          ? ""
          : "No complete classes found. Edit the text below or try the CSV template.",
    );
  }
  async function read(f: File) {
    wait("Opening timetable…");
    warn("");
    set([]);
    edit("");
    try {
      const { extract } = await import("@/lib/reader");
      preview(await extract(f, wait));
    } catch (e) {
      warn((e as Error).message + " Try pasting the schedule as text.");
    } finally {
      wait("");
    }
  }
  const readInitial = useEffectEvent(read);
  useEffect(() => {
    if (file && !started.current) {
      started.current = true;
      void readInitial(file);
    }
  }, [file]);
  const seen = new Set(sessions.map(signature));
  const checks = rows.map((r, i) => {
    if (!lesson.safeParse(r).success) return "Check time and subject";
    if (seen.has(signature(r))) return "Duplicate · skipped";
    seen.add(signature(r));
    return [...sessions, ...rows.filter((_, j) => i !== j)].some(
      (v) =>
        v.day === r.day &&
        v.start! < r.end &&
        v.end! > r.start &&
        signature(v) !== signature(r),
    )
      ? "Time overlap"
      : "";
  });
  const fresh = rows.filter((_, i) => !checks[i].startsWith("Duplicate"));
  const patch = (i: number, data: Partial<Lesson>) =>
    set(rows.map((r, j) => (i === j ? { ...r, ...data } : r)));
  return (
    <div className="importer">
      <h2>Import timetable</h2>
      <p>
        Choose a clear printed schedule. Review the weekly classes before adding
        them to your Semester calendar. Use 24-hour times.
      </p>
      <label className="drop">
        <FileUp /> Upload timetable
        <input
          disabled={!!busy}
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.tsv,.csv"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void read(f);
          }}
        />
      </label>
      <small>
        PDF, photo or text · 10 MB max · English OCR · Processed on this device
      </small>
      <details open={!rows.length && !busy}>
        <summary>Paste or correct text</summary>
        <textarea
          aria-label="Timetable text"
          rows={5}
          maxLength={150000}
          placeholder={sample}
          value={text}
          onChange={(e) => edit(e.target.value)}
        />
        <div className="actions">
          <Button
            variant="outline"
            disabled={!!busy || !text.trim()}
            onClick={() => preview(text)}
          >
            Analyse text
          </Button>
          <a
            className="link"
            download="semester-template.csv"
            href={"data:text/csv;charset=utf-8," + encodeURIComponent(sample)}
          >
            CSV template
          </a>
        </div>
      </details>
      {busy && <p role="status">{busy}</p>}
      {error && <p role="alert">{error}</p>}
      {!!rows.length && (
        <>
          <p>
            <b>{rows.length} classes detected</b> · Check times, rooms and
            batch. Remove any class you don’t attend.{" "}
            {skipped > 0 && skipped + " incomplete rows skipped."}
          </p>
          {rows.map((r, i) => (
            <fieldset key={i} className="lesson">
              <legend>
                Class {i + 1} {checks[i] && " · " + checks[i]}
              </legend>
              <select
                aria-label="Weekday"
                value={r.day}
                onChange={(e) => patch(i, { day: e.target.value })}
              >
                {days.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
              {(["start", "end"] as const).map((k) => (
                <input
                  aria-label={k}
                  key={k}
                  type="time"
                  value={r[k]}
                  onChange={(e) => patch(i, { [k]: e.target.value })}
                />
              ))}
              <input
                aria-label="Subject"
                value={r.title}
                maxLength={160}
                onChange={(e) => patch(i, { title: e.target.value })}
              />
              <input
                aria-label="Room"
                value={r.room}
                placeholder="Room"
                maxLength={120}
                onChange={(e) => patch(i, { room: e.target.value })}
              />
              <button
                aria-label={"Remove class " + (i + 1)}
                onClick={() => set(rows.filter((_, j) => j !== i))}
              >
                <Trash2 />
              </button>
            </fieldset>
          ))}
          <Button
            disabled={
              !!busy ||
              !fresh.length ||
              fresh.some((v) => !lesson.safeParse(v).success)
            }
            onClick={async () => {
              wait("Saving…");
              try {
                await save(fresh);
              } catch (e) {
                warn((e as Error).message);
              } finally {
                wait("");
              }
            }}
          >
            Add {fresh.length} to calendar
          </Button>
        </>
      )}
    </div>
  );
}
