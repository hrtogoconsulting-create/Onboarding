import { razlikaDana, radnihDanaIzmedu, dodajDane } from "./datumi";

export type Boja = "g" | "y" | "r";
export interface Svjetlo { boja: Boja; razlog: string }

const RANG: Record<Boja, number> = { r: 0, y: 1, g: 2 };
export const najgore = (a: Svjetlo, b: Svjetlo): Svjetlo => (RANG[b.boja] < RANG[a.boja] ? b : a);

export interface ZadatakZaSemafor {
  status: "OTVOREN" | "GOTOV" | "NE_TREBA" | "STOP";
  rok: Date;
  opis: string;
}

/** Zeleno: odrađeno ili ne treba. Žuto: čeka, rok nije prošao. Crveno: stop ili prošao rok. */
export function svjetloZadatka(z: ZadatakZaSemafor, danas: Date): Svjetlo {
  if (z.status === "GOTOV") return { boja: "g", razlog: "Gotovo" };
  if (z.status === "NE_TREBA") return { boja: "g", razlog: "Ne odnosi se" };
  if (z.status === "STOP") return { boja: "r", razlog: "Stop: " + z.opis };
  if (z.rok < danas) return { boja: "r", razlog: "Prošao rok: " + z.opis };
  return { boja: "y", razlog: "Čeka: " + z.opis };
}

export interface DolazakZaSemafor {
  prviDan: Date;
  znrStatus: "CEKA" | "ZELENO" | "STOP";
  faza: string;
}

/** Semafor zaposlenika = najgori semafor njegovih otvorenih koraka. */
export function svjetloDolaska(d: DolazakZaSemafor, zadaci: ZadatakZaSemafor[], danas: Date): Svjetlo {
  if (d.znrStatus === "STOP") return { boja: "r", razlog: "Stop: ZNR – nije sposoban" };
  let s: Svjetlo = { boja: "g", razlog: "Sve je na vrijeme" };
  if (d.znrStatus === "CEKA") {
    const doPrvog = razlikaDana(danas, d.prviDan);
    s = doPrvog <= 3
      ? { boja: "r", razlog: `Do prvog dana ${doPrvog} dana, a nema zelenog svjetla ZNR-a` }
      : { boja: "y", razlog: "Čeka zeleno svjetlo ZNR-a" };
  }
  for (const z of zadaci) if (z.status !== "GOTOV" && z.status !== "NE_TREBA") s = najgore(s, svjetloZadatka(z, danas));
  return s;
}

export interface ZnrZaSemafor {
  posebniRizik: boolean;
  zaprimljeno: Date;
  uputnicaPoslana: Date | null;
  termin: Date | null;
  nalaz: "SPOSOBAN" | "SPOSOBAN_UZ_OGRANICENJE" | "NIJE_SPOSOBAN" | null;
}

/** Semafor u ZNR slotu (pravila iz specifikacije, poglavlje 3). */
export function svjetloZnr(z: ZnrZaSemafor, prviDan: Date, danas: Date): Svjetlo {
  if (z.nalaz === "NIJE_SPOSOBAN") return { boja: "r", razlog: "Stop: nije sposoban. HROPS obavještava odjele." };
  if (z.nalaz) return { boja: "g", razlog: z.nalaz === "SPOSOBAN" ? "Zeleno svjetlo: sposoban" : "Zeleno svjetlo: sposoban uz ograničenje" };
  if (!z.posebniRizik) return { boja: "g", razlog: "Pregled nije potreban; osposobljavanje 1. dan" };
  if (!z.uputnicaPoslana) {
    if (radnihDanaIzmedu(z.zaprimljeno, danas) > 1) return { boja: "r", razlog: "Uputnica nije poslana u 1 radnom danu" };
  } else if (z.termin && danas > dodajDane(z.termin, 2)) {
    return { boja: "r", razlog: "Nalaz kasni više od 48 h od pregleda" };
  }
  const doPrvog = razlikaDana(danas, prviDan);
  if (doPrvog <= 3) return { boja: "r", razlog: `Prvi dan za ${doPrvog} dana, a nema zelenog svjetla` };
  if (!z.uputnicaPoslana) return { boja: "y", razlog: "Uputnica se priprema" };
  return { boja: "y", razlog: z.termin ? "Čeka nalaz nakon pregleda" : "Uputnica poslana, čeka termin" };
}
