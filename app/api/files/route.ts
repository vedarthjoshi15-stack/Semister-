import { protect, Problem } from "@/lib/auth";
import { upload, read, validate } from "@/lib/storage";
import { db, save } from "@/lib/db";
import { item } from "@/lib/model";
import { createHash } from "node:crypto";
export const POST = protect(async (r, userId) => {
  if (Number(r.headers.get("content-length")) > 4200000)
    throw new Problem("Maximum 4 MB");
  const form = await r.formData(),
    file = form.get("file");
  if (!(file instanceof File)) throw new Problem("Missing file");
  const bytes = Buffer.from(await file.arrayBuffer());
  validate(bytes, file.type);
  const hash = createHash("sha256").update(bytes).digest("hex");
  const i = item.parse({
    subject: form.get("subject") || undefined,
    topic: form.get("topic") || undefined,
    category: form.get("category") || undefined,
    faculty: form.get("faculty") || undefined,
    id: hash,
    hash,
    kind: "personalFile",
    google: false,
    title: file.name,
    mime: file.type,
    size: file.size,
  });
  if (
    await db.personalFile.findUnique({
      where: { userId_id: { userId, id: hash } },
    })
  )
    throw new Problem("Already uploaded");
  await upload(userId, hash, bytes, file.type);
  await save(userId, i);
  return Response.json(i);
});
export const GET = protect(async (r, user) => {
  const { file, bytes } = await read(
    user,
    r.nextUrl.searchParams.get("id") || "",
  );
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": file.mime!,
      "Content-Disposition":
        (r.nextUrl.searchParams.has("download") ? "attachment" : "inline") +
        "; filename*=UTF-8''" +
        encodeURIComponent(file.title),
      "Cache-Control": "private, no-store",
      "Content-Security-Policy": "sandbox; default-src 'none'",
    },
  });
});
