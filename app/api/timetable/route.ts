import { protect } from "@/lib/auth";
import { db } from "@/lib/db";
import { lesson, signature } from "@/lib/schedule";
import type { Item } from "@/lib/model";
import { z } from "zod";
export const POST = protect(async (r, userId) => {
  const entries = z
    .array(lesson)
    .min(1)
    .max(100)
    .parse(await r.json());
  const existing = await db.timetableSession.findMany({ where: { userId } });
  const seen = new Set(existing.map((row) => signature(row.data as Item)));
  const data = entries
    .filter((v) => {
      if (seen.has(signature(v))) return false;
      seen.add(signature(v));
      return true;
    })
    .map((v) => {
      const id = crypto.randomUUID();
      return {
        id,
        userId,
        source: "personal",
        data: {
          ...v,
          id,
          kind: "timetableSession",
          category: /\blab\b|practical/i.test(v.title)
            ? "Practical"
            : "Lecture",
        },
      };
    });
  const result = data.length
    ? await db.timetableSession.createMany({ data })
    : { count: 0 };
  return Response.json(result);
});
