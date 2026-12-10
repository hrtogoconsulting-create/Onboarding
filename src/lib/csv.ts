import { parsirajDatum } from "./datumi";
import { oibFormatIspravan, oibKontrolaIspravna } from "./oib";

export const CSV_STUPCI = [
  "kadrovski_kljuc",
  "ime_prezime",
  "oib",
  "poduzece",
  "pozicija",
  "odjel",
  "voditelj",
  "voditelj_email",
  "email_zaposlenika",
  "prvi_dan",
  "posebni_rizik",
] as const;

export const CSV_ZAGLAVLJE = CSV_STUPCI.join(";");

const OBAVEZNI = CSV_STUPCI.filter((s) => s !== "posebni_rizik");

export type CsvRed = Record<(typeof CSV_STUPCI)[number], string>;

export interface ProvjerenRed {
  broj: number; // redak u datoteci (zaglavlje je 1)
  podaci: CsvRed;
  prviDan: Date | null;
  posebniRizik: boolean;
  poduzeceId: string | null;
  greske: string[];
  upozorenja: string[];
}

export interface Sifrarnici {
  poduzeca: { id: string; naziv: string; kratica: string }[];
  pozicije: { naziv: string; posebniRizik: boolean }[];
  /** ključevi "kadrovskiKljuc|poduzeceId|yyyy-mm-dd" koji su već uvezeni */
  postojeci: Set<string>;
  danas: Date;
}

/** Rastavlja CSV (točka sa zarezom ili zarez, podržava navodnike). */
export function rastaviCsv(tekst: string): string[][] {
  const t = tekst.replace(/^﻿/, "");
  const prviRed = t.split(/\r?\n/, 1)[0] ?? "";
  const sep = prviRed.includes(";") ? ";" : ",";
  const redovi: string[][] = [];
  let red: string[] = [];
  let polje = "";
  let uNavodnicima = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (uNavodnicima) {
      if (c === '"') {
        if (t[i + 1] === '"') { polje += '"'; i++; }
        else uNavodnicima = false;
      } else polje += c;
    } else if (c === '"') uNavodnicima = true;
    else if (c === sep) { red.push(polje); polje = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      red.push(polje); polje = "";
      redovi.push(red); red = [];
    } else polje += c;
  }
  if (polje !== "" || red.length) { red.push(polje); redovi.push(red); }
  return redovi.filter((r) => r.some((p) => p.trim() !== ""));
}

const EMAIL = /^[^\s@;,]+@[^\s@;,]+\.[^\s@;,]+$/;
const normaliziraj = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

export function provjeriCsv(tekst: string, s: Sifrarnici): { redovi: ProvjerenRed[]; greskaDatoteke: string | null } {
  const sirovo = rastaviCsv(tekst);
  if (sirovo.length < 2) return { redovi: [], greskaDatoteke: "Datoteka je prazna ili ima samo zaglavlje." };
  const zaglavlje = sirovo[0].map((h) => h.trim().toLowerCase());
  const nedostaju = CSV_STUPCI.filter((st) => !zaglavlje.includes(st));
  if (nedostaju.length)
    return { redovi: [], greskaDatoteke: `U zaglavlju nedostaju stupci: ${nedostaju.join(", ")}. Očekivano zaglavlje: ${CSV_ZAGLAVLJE}` };

  const uDatoteci = new Set<string>();
  const redovi = sirovo.slice(1).map((celije, i): ProvjerenRed => {
    const p = Object.fromEntries(
      CSV_STUPCI.map((st) => [st, (celije[zaglavlje.indexOf(st)] ?? "").trim()]),
    ) as CsvRed;
    const greske: string[] = [];
    const upozorenja: string[] = [];

    for (const st of OBAVEZNI) if (!p[st]) greske.push(`nedostaje ${st.replace(/_/g, " ")}`);

    if (p.oib) {
      if (!oibFormatIspravan(p.oib)) greske.push("OIB mora imati 11 znamenki");
      else if (!oibKontrolaIspravna(p.oib)) upozorenja.push("kontrolna znamenka OIB-a ne odgovara, provjeriti u HR+");
    }

    const pod = p.poduzece
      ? s.poduzeca.find((x) => normaliziraj(x.naziv) === normaliziraj(p.poduzece) || normaliziraj(x.kratica) === normaliziraj(p.poduzece))
      : undefined;
    if (p.poduzece && !pod) greske.push(`poduzeće „${p.poduzece}” nije s popisa`);

    const prviDan = p.prvi_dan ? parsirajDatum(p.prvi_dan) : null;
    if (p.prvi_dan && !prviDan) greske.push("prvi dan nije valjan datum");
    if (prviDan && prviDan < s.danas) upozorenja.push("prvi dan je u prošlosti");

    if (p.voditelj_email && !EMAIL.test(p.voditelj_email)) greske.push("email voditelja nije ispravan");
    if (p.email_zaposlenika && !EMAIL.test(p.email_zaposlenika)) greske.push("email zaposlenika nije ispravan");

    let posebniRizik = false;
    const r = p.posebni_rizik.toLowerCase();
    if (["da", "1", "true", "d"].includes(r)) posebniRizik = true;
    else if (["ne", "0", "false", "n"].includes(r)) posebniRizik = false;
    else if (r === "") {
      const poz = s.pozicije.find((x) => normaliziraj(x.naziv) === normaliziraj(p.pozicija));
      posebniRizik = poz?.posebniRizik ?? false;
      upozorenja.push(poz ? "posebni rizik preuzet iz tablice pozicija" : "posebni rizik nije upisan, uzeto „ne”");
    } else greske.push("posebni rizik mora biti „da” ili „ne”");

    if (pod && prviDan && p.kadrovski_kljuc) {
      const kljuc = `${p.kadrovski_kljuc}|${pod.id}|${prviDan.toISOString().slice(0, 10)}`;
      if (s.postojeci.has(kljuc)) greske.push("već je uvezen");
      else if (uDatoteci.has(kljuc)) greske.push("isti red se ponavlja u datoteci");
      uDatoteci.add(kljuc);
    }

    return { broj: i + 2, podaci: p, prviDan, posebniRizik, poduzeceId: pod?.id ?? null, greske, upozorenja };
  });
  return { redovi, greskaDatoteke: null };
}
