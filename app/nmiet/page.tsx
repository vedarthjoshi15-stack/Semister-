"use client";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  FileText,
  ArrowUpRight,
  Share2,
  Download,
  Layers,
} from "lucide-react";
import { programmes } from "@/lib/nmiet";
import { InstallButton } from "../pwa";
import Link from "next/link";
export default function Library() {
  const [current, choose] = useState("");
  const [status, say] = useState("");
  const [search, filter] = useState("");
  useEffect(() => {
    const read = () => {
      const hash = location.hash.slice(1);
      choose(programmes.some(([id]) => id === hash) ? hash : "");
      filter("");
      say("");
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  const groups = programmes
    .filter(([key]) => !current || current === key)
    .map(([id, p]) => ({
      ...p,
      id,
      docs: p.docs.filter((d) =>
        (id + " " + p.name + " " + d.name)
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
      ),
    }))
    .filter((p) => p.docs.length);
  const total = groups.reduce((n, p) => n + p.docs.length, 0);
  async function share(url: string, title: string) {
    try {
      if (navigator.share) {
        await navigator.share({ url, title });
        return;
      }
      await navigator.clipboard.writeText(url);
      say("Link copied");
    } catch (e) {
      if ((e as Error).name !== "AbortError") say(url);
    }
  }
  function download() {
    const text = groups
      .map(
        (p) =>
          p.name + "\n" + p.docs.map((d) => d.name + "\n" + d.url).join("\n"),
      )
      .join("\n\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([text], { type: "text/plain;charset=utf-8" }),
    );
    a.download = "nmiet-" + (current || "documents") + ".txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <main className="library">
      <div className="between">
        <Link href="/" className="link">
          <ArrowLeft /> Semester
        </Link>
        <InstallButton />
      </div>
      <section className="library-title">
        <small>
          <Layers /> NMIET · TALEGAON
        </small>
        <h1>Department documents</h1>
        <p>
          Browse syllabi and curriculum structures from{" "}
          <a
            href="https://www.nmiet.edu.in/academics/download/"
            target="_blank"
            rel="noopener noreferrer"
          >
            NMIET’s public library ↗
          </a>
          . Open a PDF to save it on your phone.
        </p>
      </section>
      <div className="fields">
        <label>
          Department or programme
          <select
            value={current}
            onChange={(e) => {
              const id = e.target.value;
              choose(id);
              location.hash = id;
              filter("");
              say("");
            }}
          >
            <option value="">All programmes</option>
            {programmes.map(([k, p]) => (
              <option value={k} key={k}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Search documents
          <input
            type="search"
            placeholder="Try third year or MBA"
            value={search}
            onChange={(e) => filter(e.target.value)}
          />
        </label>
      </div>
      <div className="actions">
        <strong aria-live="polite">
          {total} {total === 1 ? "PDF" : "PDFs"}
        </strong>
        <button
          className="link"
          onClick={() => share(location.href, "NMIET documents")}
        >
          <Share2 />
          Share {current ? "department" : "library"}
        </button>
        <button className="link" disabled={!total} onClick={download}>
          <Download />
          Export links
        </button>
      </div>
      <div role="status">{status}</div>
      {!total && <p>No matching documents. Try another year or programme.</p>}
      {groups.map((p) => (
        <section className="panel" key={p.id}>
          <h2>{p.name}</h2>
          {p.docs.map((d) => (
            <div className="document-row" key={d.url}>
              <a href={d.url} target="_blank" rel="noopener noreferrer">
                <FileText />
                {d.name}
                <ArrowUpRight />
              </a>
              <button
                aria-label={"Share " + p.name + " " + d.name}
                onClick={() => share(d.url, p.name + " · " + d.name)}
              >
                <Share2 />
              </button>
            </div>
          ))}
          {programmes.slice(1, 9).some(([id]) => id === p.id) && current && (
            <a className="link" href="#first">
              First year · Common syllabus →
            </a>
          )}
        </section>
      ))}
      <p>
        Semester is an independent student tool. NMIET hosts these public
        documents. Check the institute website for revisions.
      </p>
    </main>
  );
}
