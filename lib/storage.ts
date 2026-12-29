import { put, get, del } from "@vercel/blob";
import {
  S3Client,
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { db } from "./db";
import { owned, type Item } from "./model";
import { Problem } from "./auth";
const env = process.env;
const s3 = !!(
  env.STORAGE_ACCESS_KEY &&
  env.STORAGE_BUCKET &&
  env.STORAGE_SECRET_KEY &&
  env.STORAGE_ENDPOINT
);
const blob = !s3 && !!(env.BLOB_READ_WRITE_TOKEN || env.BLOB_STORE_ID);
export const storage = s3 || blob;
function client() {
  if (!s3) throw new Problem("Private storage requires administrator setup");
  return new S3Client({
    endpoint: env.STORAGE_ENDPOINT,
    region: "auto",
    forcePathStyle: true,
    credentials: {
      accessKeyId: env.STORAGE_ACCESS_KEY!,
      secretAccessKey: env.STORAGE_SECRET_KEY!,
    },
  });
}
const params = (user: string, id: string) => ({
  Bucket: env.STORAGE_BUCKET!,
  Key: user + "/" + id,
});
export async function upload(
  user: string,
  id: string,
  Body: Buffer,
  ContentType: string,
) {
  if (blob) {
    await put(params(user, id).Key, Body, {
      access: "private",
      contentType: ContentType,
      addRandomSuffix: false,
    });
    return;
  }
  await client().send(
    new PutObjectCommand({ ...params(user, id), Body, ContentType }),
  );
}
export async function remove(user: string, id: string) {
  if (blob) return del(params(user, id).Key);
  await client().send(new DeleteObjectCommand(params(user, id)));
}
export async function read(user: string, id: string) {
  const f = await db.personalFile.findUnique({ where: owned(user, id) });
  if (!f) throw new Problem("File unavailable", 404);
  const file = f.data as Item;
  if (blob) {
    const result = await get(params(user, id).Key, {
      access: "private",
      useCache: false,
    });
    if (!result || result.statusCode !== 200)
      throw new Problem("File unavailable", 404);
    return {
      file,
      bytes: Buffer.from(await new Response(result.stream).arrayBuffer()),
    };
  }
  const r = await client().send(new GetObjectCommand(params(user, id)));
  return { file, bytes: Buffer.from(await r.Body!.transformToByteArray()) };
}
export function validate(bytes: Buffer, mime: string) {
  const magic: Record<string, string> = {
    "application/pdf": "255044462d",
    "image/png": "89504e470d0a1a0a",
    "image/jpeg": "ffd8ff",
  };
  if (
    bytes.length > 4000000 ||
    !magic[mime] ||
    !bytes.toString("hex", 0, 8).startsWith(magic[mime])
  )
    throw new Problem("Choose a PDF, PNG or JPEG up to 4 MB");
}
