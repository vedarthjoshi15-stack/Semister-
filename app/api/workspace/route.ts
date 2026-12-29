import { aiAvailable } from "@/lib/ai-config";
import { protect, Problem } from "@/lib/auth";
import { db, writePersonal, table, list } from "@/lib/db";
import { storage, remove } from "@/lib/storage";
import { writable, kinds, owned } from "@/lib/model";
import { z } from "zod";
import { unseal } from "@/lib/google";
export const GET = protect(async (_, userId) => {
  const c = await db.classroomConnection.findUnique({ where: { userId } });
  const all = await list(userId);
  const denied = all
    .filter(
      (i) =>
        i.google &&
        i.kind === "course" &&
        i.status?.startsWith("Access denied"),
    )
    .map((i) => i.id);
  const rows = all.filter(
    (i) =>
      !i.google ||
      (c?.token &&
        (i.kind === "course" || !denied.includes(i.id.split("/")[0]))),
  );
  return Response.json(
    {
      rows,
      connected: !!c?.token,
      last: c?.lastSync,
      status: c?.status,
      archived: c?.archived,
      storage,
      ai: aiAvailable,
      classroom: !!process.env.GOOGLE_TOKEN_ENCRYPTION_KEY,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
});
export const PUT = protect(async (r, user) => {
  const i = writable.parse(await r.json());
  await writePersonal(user, i);
  return Response.json(i);
});
export const DELETE = protect(async (r, userId) => {
  const { kind, id } = z
    .object({
      kind: z.enum([...kinds, "account", "disconnect"]),
      id: z.string(),
    })
    .parse(await r.json());
  if (kind === "account" || kind === "disconnect") {
    const c = await db.classroomConnection.findUnique({ where: { userId } });
    if (c?.token) {
      try {
        await fetch("https://oauth2.googleapis.com/revoke", {
          method: "POST",
          body: new URLSearchParams({ token: unseal(c.token, userId) }),
          signal: AbortSignal.timeout(8000),
        });
      } catch {}
    }
    await db.classroomConnection.deleteMany({ where: { userId } });
    if (kind === "account") {
      for (const f of await db.personalFile.findMany({ where: { userId } }))
        await remove(userId, f.id);
      await db.user.delete({ where: { id: userId } });
    } else
      await db.$transaction(
        kinds.map((k) =>
          table(k).deleteMany({ where: { userId, source: "google" } }),
        ),
      );
  } else {
    const t = table(kind);
    const f = await t.findUnique({ where: owned(userId, id) });
    if (!f || f.source !== "personal") throw new Problem("Unavailable", 404);
    if (kind === "personalFile") await remove(userId, id);
    await t.deleteMany({ where: { userId, id, source: "personal" } });
  }
  return Response.json({ ok: true });
});
