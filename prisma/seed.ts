// Probni podaci za razvoj i pregled. Sve osobe i OIB-i su izmišljeni.
import { PrismaClient, type Uloga } from "@prisma/client";
import bcrypt from "bcryptjs";
import { danas as danasFn, dodajDane, dodajMjesece, dodajRadneDane } from "../src/lib/datumi";

const db = new PrismaClient();

const PODUZECA = [
  ["M SAN Grupa", "MSG"],
  ["MR servis", "MRS"],
  ["M SAN Logistika", "MSL"],
  ["M SAN Eko", "MSE"],
] as const;

// Iz „Onboarding plan po pozicijama” (7. 12. 2026.). Posebni rizik treba potvrditi ZNR (npr. proizvodnja).
const POZICIJE: [string, boolean][] = [
  ["Skladišni radnik", true], ["Pomoćni skladišni radnik", true], ["Operativni radnik u logistici i proizvodnji", true],
  ["Vozač", true], ["Dostavljač", true], ["Servisni tehničar", true], ["Servisni specijalist", true],
  ["Disponent", false], ["Koordinator transporta", false], ["Planer-analitičar u logistici", false],
  ["Djelatnik prijema servisa", false], ["Administrator servisa", false],
  ["Komercijalni asistent", false], ["Key account manager", false], ["Product manager", false],
  ["Referent nabave", false], ["Tehničar u proizvodnji", false],
];

const KORISNICI: [string, string, Uloga[]][] = [
  ["hrops@demo.hr", "Hana Ops (HROPS)", ["HROPS"]],
  ["znr@demo.hr", "Zoran Nikolić (ZNR)", ["ZNR"]],
  ["hrbp@demo.hr", "Helena Barić (HRBP)", ["HRBP"]],
  ["it@demo.hr", "Ivo Tadić (IT i Nabava)", ["IT_NABAVA"]],
  ["marko.kovac@demo.hr", "Marko Kovač", ["VODITELJ"]],
  ["ana.novak@demo.hr", "Ana Novak", ["VODITELJ"]],
  ["petra.babic@demo.hr", "Petra Babić", ["MENTOR"]],
  ["ivana.horvat@demo.hr", "Ivana Horvat", ["ZAPOSLENIK"]],
];

async function main() {
  const T = danasFn();
  const d = (n: number) => dodajDane(T, n);

  // Čisti sve (samo za razvoj!)
  await db.$transaction([
    db.email.deleteMany(), db.revizija.deleteMany(), db.zadatak.deleteMany(), db.znrZapis.deleteMany(),
    db.dolazak.deleteMany(), db.uvoz.deleteMany(), db.sesija.deleteMany(), db.korisnik.deleteMany(),
    db.rok.deleteMany(), db.pozicija.deleteMany(), db.poduzece.deleteMany(),
  ]);

  const pod: Record<string, string> = {};
  for (const [naziv, kratica] of PODUZECA) pod[kratica] = (await db.poduzece.create({ data: { naziv, kratica } })).id;
  for (const [naziv, posebniRizik] of POZICIJE)
    await db.pozicija.create({ data: { naziv, posebniRizik, lijecnickiPregled: posebniRizik } });

  const hash = await bcrypt.hash("Demo2026!", 10);
  for (const [email, imePrezime, uloge] of KORISNICI)
    await db.korisnik.create({ data: { email, imePrezime, uloge, lozinkaHash: hash } });

  const uvoz = await db.uvoz.create({
    data: { datoteka: "probni_podaci.csv", uvezaoId: "seed", uvezaoIme: "Hana Ops (HROPS)", redova: 7, uvezeno: 7, greske: [] },
  });

  type Primjer = {
    kljuc: string; ime: string; oib: string; pk: keyof typeof pod | string; poz: string; odj: string;
    vod: [string, string]; email: string; prvi: number; rizik: boolean;
    zaprimljeno: number; uputnica?: number; termin?: number; nalaz?: "SPOSOBAN" | "NIJE_SPOSOBAN";
    zaposlen?: boolean; mentor?: [string, string]; buddy?: string;
  };
  const MK: [string, string] = ["Marko Kovač", "marko.kovac@demo.hr"];
  const AN: [string, string] = ["Ana Novak", "ana.novak@demo.hr"];
  const P: Primjer[] = [
    { kljuc: "MSL-0801", ime: "Ivana Horvat", oib: "69435151530", pk: "MSL", poz: "Skladišni radnik", odj: "Skladište Zagreb", vod: MK, email: "ivana.horvat@demo.hr", prvi: 4, rizik: true, zaprimljeno: -14, uputnica: -13, termin: -10, nalaz: "SPOSOBAN", zaposlen: true, mentor: ["Petra Babić", "petra.babic@demo.hr"], buddy: "Luka Marić" },
    { kljuc: "MSL-0802", ime: "Dino Matić", oib: "12345678903", pk: "MSL", poz: "Vozač", odj: "Transport", vod: MK, email: "dino.matic@demo.hr", prvi: 8, rizik: true, zaprimljeno: -8, uputnica: -7, termin: -4 },
    { kljuc: "MRS-0311", ime: "Marta Ilić", oib: "33392005961", pk: "MRS", poz: "Servisni tehničar", odj: "Servis", vod: AN, email: "marta.ilic@demo.hr", prvi: 16, rizik: true, zaprimljeno: -5 },
    { kljuc: "MRS-0312", ime: "Tomislav Jurić", oib: "94577403194", pk: "MRS", poz: "Servisni tehničar", odj: "Servis", vod: AN, email: "tomislav.juric@demo.hr", prvi: 3, rizik: true, zaprimljeno: -9, uputnica: -8, termin: 1 },
    { kljuc: "MSG-1501", ime: "Karlo Vidović", oib: "82137925164", pk: "MSG", poz: "Key account manager", odj: "Prodaja", vod: ["Igor Šarić", "igor.saric@demo.hr"], email: "karlo.vidovic@demo.hr", prvi: 17, rizik: false, zaprimljeno: 0 },
    { kljuc: "MSL-0803", ime: "Lana Božić", oib: "45716423001", pk: "MSL", poz: "Skladišni radnik", odj: "Skladište Zagreb", vod: MK, email: "lana.bozic@demo.hr", prvi: 20, rizik: true, zaprimljeno: 0 },
    { kljuc: "MSL-0804", ime: "Josip Grgić", oib: "28749461432", pk: "MSL", poz: "Pomoćni skladišni radnik", odj: "Skladište Zagreb", vod: MK, email: "josip.grgic@demo.hr", prvi: 10, rizik: true, zaprimljeno: -6, uputnica: -5, termin: -2, nalaz: "NIJE_SPOSOBAN" },
  ];

  for (const p of P) {
    const prviDan = d(p.prvi);
    const znrStatus = !p.rizik || p.nalaz === "SPOSOBAN" ? "ZELENO" : p.nalaz === "NIJE_SPOSOBAN" ? "STOP" : "CEKA";
    const dol = await db.dolazak.create({
      data: {
        kadrovskiKljuc: p.kljuc, imePrezime: p.ime, poduzeceId: pod[p.pk], pozicija: p.poz, odjel: p.odj,
        voditeljIme: p.vod[0], voditeljEmail: p.vod[1], emailZaposlenika: p.email, prviDan,
        krajProbnog: dodajMjesece(prviDan, 6), posebniRizik: p.rizik, znrStatus,
        faza: p.nalaz === "NIJE_SPOSOBAN" ? "ODUSTAO" : p.zaposlen ? "ZAPOSLEN" : "PRIPREMA",
        mentorIme: p.mentor?.[0], mentorEmail: p.mentor?.[1], buddyIme: p.buddy,
        smjena: p.mentor ? "06:00 (jutarnja)" : null, mjestoJavljanja: p.mentor ? "Skladište Zagreb, ulaz B" : null,
        uvozId: uvoz.id, createdAt: d(p.zaprimljeno),
      },
    });
    await db.znrZapis.create({
      data: {
        dolazakId: dol.id, oib: p.oib, posebniRizik: p.rizik, zaprimljeno: d(p.zaprimljeno),
        uputnicaPoslana: p.uputnica !== undefined ? d(p.uputnica) : null,
        termin: p.termin !== undefined ? d(p.termin) : null,
        nalaz: p.nalaz ?? null, datumNalaza: p.nalaz ? d((p.termin ?? 0) + 1) : null,
      },
    });
    const zad = (uloga: Uloga, vrsta: string, opis: string, rok: Date, gotov = false) =>
      db.zadatak.create({
        data: { dolazakId: dol.id, uloga, vrsta, opis, rok, status: gotov ? "GOTOV" : "OTVOREN", zavrsioIme: gotov ? "probni podaci" : null, zavrseno: gotov ? rok : null },
      });
    if (p.rizik) {
      await zad("ZNR", "ZNR_UPUTNICA", "Poslati uputnicu medicini rada (posebni rizik)", dodajRadneDane(d(p.zaprimljeno), 1), p.uputnica !== undefined);
      if (p.uputnica !== undefined)
        await zad("ZNR", "ZNR_NALAZ", "Upisati nalaz medicine rada", p.termin !== undefined ? d(p.termin + 2) : d(p.prvi - 3), !!p.nalaz);
    }
    if (znrStatus === "ZELENO")
      await zad("HROPS", "HROPS_ZAPOSLITI", "ZNR dao zeleno svjetlo: zaposliti u HR+ i potvrditi u aplikaciji", dodajRadneDane(p.nalaz ? d((p.termin ?? 0) + 1) : d(p.zaprimljeno), 1), !!p.zaposlen);
    if (p.nalaz === "NIJE_SPOSOBAN")
      await zad("HROPS", "HROPS_STOP", "ZNR: nije sposoban. Obavijestiti odjele, stornirati pripremu, TAS natrag na selekciju", d(p.termin! + 1));
    if (p.zaposlen) {
      await zad("VODITELJ", "VODITELJ_PODACI", "Dodijeliti mentora i buddyja, upisati smjenu, vrijeme i mjesto javljanja te tko dočekuje", d(-7), true);
      await zad("IT_NABAVA", "IT_PRISTUPI", "IT: korisnički račun, oprema, role i pristupi", d(p.prvi - 1));
      await zad("IT_NABAVA", "NABAVA_OPREMA", "Nabava: radna i zaštitna oprema (posebni rizik)", d(p.prvi - 1));
    }
  }
  console.log(`Probni podaci spremni: ${P.length} dolazaka, ${KORISNICI.length} korisnika (lozinka Demo2026!).`);
}

main().finally(() => db.$disconnect());
