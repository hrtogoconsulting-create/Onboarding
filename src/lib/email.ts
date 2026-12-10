import type { Prisma } from "@prisma/client";
import { db } from "./db";

type Tx = Prisma.TransactionClient | typeof db;

export interface Poruka { od: string; za: string; predmet: string; tijelo: string; dolazakId?: string }

/**
 * Slanje emaila. Dok se ne odabere servis za email, aplikacija radi u TESTNOM načinu:
 * poruka se ne šalje nikome, nego se sprema i vidi na ekranu „Test emailovi”.
 */
export async function posaljiEmail(tx: Tx, p: Poruka) {
  const nacin = process.env.EMAIL_MODE === "live" ? "LIVE" : "TEST";
  if (nacin === "LIVE") {
    // Namjerno nije spojeno: stvarno slanje uključuje se tek kad IT odabere servis.
    throw new Error("Stvarno slanje emailova još nije podešeno. Postavite EMAIL_MODE=test.");
  }
  await tx.email.create({ data: { ...p, nacin } });
}
