import type { Prisma } from "@prisma/client";
import { db } from "./db";

type Tx = Prisma.TransactionClient | typeof db;

export async function zapisi(
  tx: Tx,
  k: { id: string; imePrezime: string } | null,
  radnja: string,
  entitet: string,
  entitetId: string | null,
  detalji?: Prisma.InputJsonValue,
) {
  await tx.revizija.create({
    data: { korisnikId: k?.id, korisnik: k?.imePrezime ?? "sustav", radnja, entitet, entitetId, detalji },
  });
}
