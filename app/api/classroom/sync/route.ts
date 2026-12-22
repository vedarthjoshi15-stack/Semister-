import { protect } from "@/lib/auth";
import { db } from "@/lib/db";
import { sync } from "@/lib/sync";
export const maxDuration = 300;
export const POST = protect(async (r, userId) => {
  if (r.nextUrl.searchParams.has("archived"))
    await db.classroomConnection.update({
      where: { userId },
      data: { archived: r.nextUrl.searchParams.get("archived") === "true" },
    });
  return Response.json({ status: await sync(userId) });
});
