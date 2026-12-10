import type { Prisma } from "@prisma/client";
import { db } from "./db";

type Tx = Prisma.TransactionClient | typeof db;

/** Zadani rokovi (dani). HRBP ih mijenja u Postavkama, za sva poduzeća ili za jedno. */
export const ZADANI_ROKOVI = {
  uputnica_radnih_dana: { dana: 1, opis: "ZNR šalje uputnicu medicini rada (radni dani od uvoza)" },
  nalaz_dana_od_pregleda: { dana: 2, opis: "Nalaz medicine rada od dana pregleda (kalendarski dani)" },
  zaposliti_radnih_dana: { dana: 1, opis: "HROPS zapošljava u HR+ nakon zelenog svjetla (radni dani)" },
  voditelj_radnih_dana: { dana: 2, opis: "Voditelj dodjeljuje mentora i buddyja (radni dani)" },
  najava_dana_prije: { dana: 4, opis: "Najava prvog dana (dana prije dolaska)" },
  probni_mjeseci: { dana: 6, opis: "Trajanje probnog rada (mjeseci)" },
} as const;

export type KljucRoka = keyof typeof ZADANI_ROKOVI;

export async function rok(tx: Tx, kljuc: KljucRoka, poduzeceId: string): Promise<number> {
  const r =
    (await tx.rok.findFirst({ where: { kljuc, poduzeceId } })) ??
    (await tx.rok.findFirst({ where: { kljuc, poduzeceId: null } }));
  return r?.dana ?? ZADANI_ROKOVI[kljuc].dana;
}
