// Tko što smije. Jedno mjesto za sva pravila pristupa (specifikacija, poglavlja 2, 4 i 7).
import type { Uloga } from "@prisma/client";

export const NAZIV_ULOGE: Record<Uloga, string> = {
  HROPS: "HROPS",
  ZNR: "ZNR",
  VODITELJ: "Voditelj",
  HRBP: "HRBP",
  IT_NABAVA: "IT i Nabava",
  MENTOR: "Mentor",
  ZAPOSLENIK: "Zaposlenik",
};

export type Ekran = "zadaci" | "dolasci" | "uvoz" | "znr" | "emailovi" | "postavke";

const EKRANI: Record<Ekran, Uloga[]> = {
  zadaci: ["HROPS", "ZNR", "VODITELJ", "HRBP", "IT_NABAVA", "MENTOR"],
  dolasci: ["HROPS", "VODITELJ", "HRBP", "MENTOR", "ZAPOSLENIK"],
  uvoz: ["HROPS", "HRBP"],
  znr: ["ZNR"], // ZNR slot vidi samo ZNR
  emailovi: ["HROPS", "HRBP"],
  postavke: ["HRBP"],
};

export const NAZIV_EKRANA: Record<Ekran, string> = {
  zadaci: "Moji zadaci",
  dolasci: "Dolasci",
  uvoz: "Unos i uvoz",
  znr: "ZNR slot",
  emailovi: "Test emailovi",
  postavke: "Postavke",
};

export function smijeEkran(uloge: Uloga[], e: Ekran): boolean {
  return uloge.some((u) => EKRANI[e].includes(u));
}

export function ekraniZa(uloge: Uloga[]): Ekran[] {
  return (Object.keys(EKRANI) as Ekran[]).filter((e) => smijeEkran(uloge, e));
}

export function pocetniEkran(uloge: Uloga[]): Ekran {
  return ekraniZa(uloge)[0] ?? "zadaci";
}

/** Vidi li korisnik sve dolaske (inače samo svoje). */
export const vidiSveDolaske = (uloge: Uloga[]) => uloge.includes("HROPS") || uloge.includes("HRBP");

/**
 * Prisma "where" za dolaske koje korisnik smije vidjeti.
 * Vraća null ako ne smije vidjeti nijedan.
 */
export function filterDolazaka(k: { email: string; uloge: Uloga[] }) {
  if (vidiSveDolaske(k.uloge)) return {};
  const ili: object[] = [];
  const email = { equals: k.email, mode: "insensitive" as const };
  if (k.uloge.includes("VODITELJ")) ili.push({ voditeljEmail: email });
  if (k.uloge.includes("MENTOR")) ili.push({ mentorEmail: email });
  if (k.uloge.includes("ZAPOSLENIK")) ili.push({ emailZaposlenika: email });
  return ili.length ? { OR: ili } : null;
}

/** Zadaci: uloga vidi svoje zadatke; voditelj i mentor samo za svoje ljude; HRBP vidi sve. */
export function filterZadataka(k: { email: string; uloge: Uloga[] }) {
  if (k.uloge.includes("HRBP")) return {};
  const email = { equals: k.email, mode: "insensitive" as const };
  const ili: object[] = [];
  for (const u of k.uloge) {
    if (u === "VODITELJ") ili.push({ uloga: u, dolazak: { voditeljEmail: email } });
    else if (u === "MENTOR") ili.push({ uloga: u, dolazak: { mentorEmail: email } });
    else if (u !== "ZAPOSLENIK") ili.push({ uloga: u });
  }
  return ili.length ? { OR: ili } : null;
}

/** Smije li korisnik zatvoriti zadatak određene uloge. */
export const smijeZatvoritiZadatak = (uloge: Uloga[], ulogaZadatka: Uloga) =>
  uloge.includes(ulogaZadatka) || (uloge.includes("HRBP") && ulogaZadatka !== "ZNR");

/** Status ZNR-a kako ga vide ostali: samo da/ne/čeka, nikad OIB ni nalaz. */
export const ZNR_STATUS_TEKST = {
  CEKA: "Čeka zeleno svjetlo",
  ZELENO: "Sposoban: da",
  STOP: "Sposoban: ne",
} as const;
