import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  createHash,
} from "node:crypto";
import { Problem } from "./auth";
import { deadline, type Item } from "./model";
const env = process.env;
export const scopes = [
  "courses",
  "coursework.me",
  "courseworkmaterials",
  "announcements",
  "topics",
].map((s) => "https://www.googleapis.com/auth/classroom." + s + ".readonly");
export function hasClassroomScopes(value: string = "") {
  const granted = new Set(value.split(/\s+/));
  // Google may return the student-submissions alias for coursework.me.
  if (
    granted.has(
      "https://www.googleapis.com/auth/classroom.student-submissions.me.readonly",
    )
  )
    granted.add(
      "https://www.googleapis.com/auth/classroom.coursework.me.readonly",
    );
  return scopes.every((scope) => granted.has(scope));
}
export const callback = () =>
  new URL("/api/classroom/callback", env.AUTH_URL).href;
function key() {
  const k = Buffer.from(env.GOOGLE_TOKEN_ENCRYPTION_KEY || "", "base64");
  if (k.length !== 32) throw new Problem("Classroom needs administrator setup");
  return k;
}
export function seal(value: string, user: string) {
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", key(), iv);
  cipher.setAAD(Buffer.from(user));
  return Buffer.concat([
    iv,
    cipher.update(value, "utf8"),
    cipher.final(),
    cipher.getAuthTag(),
  ]).toString("base64");
}
export function unseal(value: string, user: string) {
  const b = Buffer.from(value, "base64"),
    cipher = createDecipheriv("aes-256-gcm", key(), b.subarray(0, 12));
  cipher.setAAD(Buffer.from(user));
  cipher.setAuthTag(b.subarray(-16));
  return Buffer.concat([
    cipher.update(b.subarray(12, -16)),
    cipher.final(),
  ]).toString();
}
export function consent() {
  key();
  const state = randomBytes(32).toString("base64url"),
    verifier = randomBytes(48).toString("base64url");
  const params = new URLSearchParams({
    state,
    client_id: env.AUTH_GOOGLE_ID!,
    redirect_uri: callback(),
    response_type: "code",
    scope: ["openid", ...scopes].join(" "),
    access_type: "offline",
    prompt: "select_account consent",
    code_challenge_method: "S256",
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
  });
  return {
    state,
    verifier,
    expires: new Date(Date.now() + 600000),
    url: "https://accounts.google.com/o/oauth2/v2/auth?" + params,
  };
}
export class Revoked extends Problem {
  constructor() {
    super("Access revoked or expired. Reconnect Classroom.", 403);
  }
}
export async function exchange(fields: Record<string, string>) {
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      ...fields,
      client_id: env.AUTH_GOOGLE_ID!,
      client_secret: env.AUTH_GOOGLE_SECRET!,
    }),
    signal: AbortSignal.timeout(12000),
  });
  const data = await r.json();
  if (data.error === "invalid_grant") throw new Revoked();
  if (!r.ok || !data.access_token)
    throw new Problem("Could not refresh Google access. Retry or reconnect.");
  return data as {
    access_token: string;
    refresh_token?: string;
    scope: string;
  };
}
export async function api(url: string, token: string) {
  for (let n = 0; ; n++) {
    let r: Response | undefined;
    try {
      r = await fetch(url, {
        headers: { Authorization: "Bearer " + token },
        cache: "no-store",
        signal: AbortSignal.timeout(12000),
      });
    } catch {}
    if (r?.ok) return r.json();
    if (r?.status === 403)
      throw new Problem(
        "Access denied. Check permissions or contact your institution.",
        403,
      );
    if (r?.status === 401)
      throw new Problem("Google session expired. Retry sync.", 401);
    if (n === 3 || (r && r.status < 500 && r.status !== 429))
      throw new Problem(
        r?.status === 429
          ? "Google quota reached. Try later."
          : "Classroom unavailable. Retry sync.",
      );
    await new Promise((resolve) => setTimeout(resolve, 300 * 2 ** n));
  }
}
type Link = {
  title?: string;
  url?: string;
  alternateLink?: string;
  formUrl?: string;
};
type RecordG = {
  id: string;
  name: string;
  title: string;
  section: string;
  description: string;
  text: string;
  topicId: string;
  alternateLink: string;
  state: string;
  assignedGrade?: number;
  courseWorkId: string;
  creationTime: string;
  dueDate?: Parameters<typeof deadline>[0];
  dueTime?: Parameters<typeof deadline>[1];
  materials?: {
    driveFile?: { driveFile: Link };
    form?: Link;
    youtubeVideo?: Link;
    link?: Link;
  }[];
};
export async function pages(
  token: string,
  path: string,
  field: string,
  query: Record<string, string> = {},
  archived = false,
) {
  const url = new URL("https://classroom.googleapis.com/v1/courses" + path);
  Object.entries(query).forEach(([k, v]) => url.searchParams.set(k, v));
  if (archived) url.searchParams.append("courseStates", "ARCHIVED");
  const rows = new Map<string, RecordG>(),
    seen = new Set<string>();
  for (;;) {
    const data = await api(url.href, token);
    for (const row of data[field] || []) rows.set(row.id, row);
    if (!data.nextPageToken) return [...rows.values()];
    if (seen.has(data.nextPageToken))
      throw new Problem("Incomplete page sequence");
    seen.add(data.nextPageToken);
    url.searchParams.set("pageToken", data.nextPageToken);
  }
}
export async function resources(token: string, c: RecordG) {
  const base = "/" + encodeURIComponent(c.id) + "/";
  const [topics, materials, work, news, subs] = await Promise.all([
    pages(token, base + "topics", "topic"),
    pages(token, base + "courseWorkMaterials", "courseWorkMaterial"),
    pages(token, base + "courseWork", "courseWork"),
    pages(token, base + "announcements", "announcements"),
    pages(
      token,
      base + "courseWork/-/studentSubmissions",
      "studentSubmissions",
      { userId: "me" },
    ),
  ]);
  const rows: Item[] = [];
  for (const [kind, group] of [
    ["classroomTopic", topics],
    ["material", materials],
    ["assignment", work],
    ["announcement", news],
    ["submission", subs],
  ] as const) {
    for (const a of group) {
      const s =
        kind === "assignment"
          ? subs.find((v) => v.courseWorkId === a.id)
          : kind === "submission"
            ? a
            : undefined;
      const id = c.id + "/" + kind + "/" + a.id;
      rows.push({
        kind,
        id,
        title: a.name || a.title || a.text?.slice(0, 100) || "Submission",
        text: a.description || a.text,
        subject: c.name,
        topic: topics.find((t) => t.id === a.topicId)?.name,
        parent:
          kind === "submission" ? c.id + "/assignment/" + a.courseWorkId : c.id,
        url: a.alternateLink,
        created: a.creationTime,
        google: true,
        due: deadline(a.dueDate, a.dueTime),
        status: s?.state,
        grade: s?.assignedGrade?.toString(),
      });
      a.materials?.forEach((m, n) => {
        const l = m.driveFile?.driveFile || m.form || m.youtubeVideo || m.link;
        const url = l?.alternateLink || l?.formUrl || l?.url;
        if (url?.startsWith("https://"))
          rows.push({
            kind: "attachment",
            id: id + "/" + n,
            title: l?.title || a.title || "Resource",
            url,
            subject: c.name,
            topic: topics.find((t) => t.id === a.topicId)?.name,
            parent: id,
            google: true,
            created: a.creationTime,
            category: m.youtubeVideo
              ? "Videos"
              : kind === "assignment"
                ? "Assignments"
                : "Faculty Notes",
          });
      });
    }
  }
  return rows;
}
