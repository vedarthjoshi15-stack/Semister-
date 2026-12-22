import { protect } from "@/lib/auth";
import { consent } from "@/lib/google";
import { db } from "@/lib/db";
export const POST = protect(async (r, userId) => {
  const { url, ...params } = consent();
  await db.classroomConnection.upsert({
    where: { userId },
    create: { userId, ...params },
    update: params,
  });
  return Response.json({ url });
});
