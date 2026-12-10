import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { filterDolazaka } from "./prava";
import type { Prijavljen } from "./auth";

/**
 * Jedini način na koji ekrani čitaju dolaske: uvijek kroz filter prava
 * i bez ZNR zapisa (OIB i nalaz ovdje nikad nisu uključeni).
 */
export async function dolasciZa(k: Prijavljen, dodatno: Prisma.DolazakWhereInput = {}) {
  const f = filterDolazaka(k);
  if (!f) return [];
  return db.dolazak.findMany({
    where: { AND: [f, dodatno] },
    include: { poduzece: true, zadaci: true },
    orderBy: { prviDan: "asc" },
  });
}

export async function dolazakZa(k: Prijavljen, id: string) {
  const f = filterDolazaka(k);
  if (!f) return null;
  return db.dolazak.findFirst({
    where: { AND: [f, { id }] },
    include: { poduzece: true, zadaci: { orderBy: { createdAt: "asc" } } },
  });
}
