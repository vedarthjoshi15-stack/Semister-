import { db } from "@/lib/db";
import { sync } from "@/lib/sync";
export const maxDuration = 300;
export async function GET(r: Request) {
  if (
    !process.env.CRON_SECRET ||
    r.headers.get("authorization") !== "Bearer " + process.env.CRON_SECRET
  )
    return new Response(null, { status: 401 });
  const users = await db.classroomConnection.findMany({
    where: { token: { not: null } },
    orderBy: { updatedAt: "asc" },
    select: { userId: true },
    take: 20,
  });
  for (const u of users) await sync(u.userId).catch(() => null);
  return Response.json({ attempted: users.length });
}
