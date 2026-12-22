import { PrismaClient, Prisma } from "@prisma/client";
import { kinds, owned, type Item, type Kind } from "./model";
const globalDb = globalThis as unknown as { db?: PrismaClient };
export const db = globalDb.db ?? (globalDb.db = new PrismaClient());
export const table = (kind: Kind, tx: Prisma.TransactionClient = db) =>
  tx[kind] as typeof db.material;
export async function save(
  userId: string,
  i: Item,
  tx: Prisma.TransactionClient = db,
) {
  const data = JSON.parse(JSON.stringify(i)) as Prisma.InputJsonValue;
  const relation =
    i.kind === "academicProfile"
      ? { semesterId: "current" }
      : i.kind === "semester"
        ? { departmentId: "current" }
        : i.kind === "department"
          ? { institutionId: "current" }
          : {};
  const source = i.google ? "google" : "personal";
  return table(i.kind, tx).upsert({
    where: owned(userId, i.id),
    create: { userId, id: i.id, data, source, ...relation },
    update: { data, source, ...relation },
  });
}
export async function writePersonal(user: string, i: Item) {
  if (i.kind !== "academicProfile") return save(user, i);
  return db.$transaction(async (tx) => {
    for (const [kind, title] of [
      ["institution", i.college],
      ["department", i.department],
      ["semester", i.semester],
    ] as const) {
      await save(
        user,
        { kind, id: "current", title: title || "Unspecified" },
        tx,
      );
    }
    return save(user, i, tx);
  });
}
export async function list(userId: string) {
  const rows = await Promise.all(
    kinds.map(async (kind) =>
      (await table(kind).findMany({ where: { userId } })).map((r) => ({
        ...(r.data as Item),
        created: (r.data as Item).created || r.createdAt.toISOString(),
      })),
    ),
  );
  return rows.flat().sort((a, b) => b.created.localeCompare(a.created));
}
