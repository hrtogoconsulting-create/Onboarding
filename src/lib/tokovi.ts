// Tokovi automatike iz specifikacije (poglavlje 3) koji pripadaju fazi 1:
// T1 uvoz (uvoz.ts), T3 nalaz ZNR-a, T4 potvrda zapošljavanja.
import type { Nalaz, Prisma } from "@prisma/client";
import { db } from "./db";
import { danas as danasFn, dodajDane, dodajRadneDane, hrDatum } from "./datumi";
import { rok } from "./rokovi";
import { zapisi } from "./revizija";
import { posaljiEmail } from "./email";
import type { Prijavljen } from "./auth";

type Tx = Prisma.TransactionClient;

export async function otvoriZadatakZaposliti(tx: Tx, dolazakId: string, poduzeceId: string, danas: Date) {
  const dana = await rok(tx, "zaposliti_radnih_dana", poduzeceId);
  await tx.zadatak.create({
    data: {
      dolazakId,
      uloga: "HROPS",
      vrsta: "HROPS_ZAPOSLITI",
      opis: "ZNR dao zeleno svjetlo: zaposliti u HR+ i potvrditi u aplikaciji",
      rok: dodajRadneDane(danas, dana),
    },
  });
}

async function zatvoriZadatke(tx: Tx, dolazakId: string, vrsta: string, k: Prijavljen, status: "GOTOV" | "NE_TREBA" = "GOTOV") {
  await tx.zadatak.updateMany({
    where: { dolazakId, vrsta, status: "OTVOREN" },
    data: { status, zavrsioId: k.id, zavrsioIme: k.imePrezime, zavrseno: new Date() },
  });
}

/** ZNR označi da je uputnica poslana (u fazi 2 aplikacija će sama izraditi i poslati PDF). */
export async function znrUputnicaPoslana(dolazakId: string, termin: Date | null, k: Prijavljen) {
  const danas = danasFn();
  await db.$transaction(async (tx) => {
    const z = await tx.znrZapis.findUniqueOrThrow({ where: { dolazakId }, include: { dolazak: true } });
    if (z.nalaz) throw new Error("Nalaz je već upisan.");
    await tx.znrZapis.update({ where: { dolazakId }, data: { uputnicaPoslana: z.uputnicaPoslana ?? danas, termin } });
    await zatvoriZadatke(tx, dolazakId, "ZNR_UPUTNICA", k);
    const otvoren = await tx.zadatak.findFirst({ where: { dolazakId, vrsta: "ZNR_NALAZ", status: "OTVOREN" } });
    const dana = await rok(tx, "nalaz_dana_od_pregleda", z.dolazak.poduzeceId);
    const rokNalaza = termin ? dodajDane(termin, dana) : dodajDane(z.dolazak.prviDan, -3);
    if (otvoren) await tx.zadatak.update({ where: { id: otvoren.id }, data: { rok: rokNalaza } });
    else
      await tx.zadatak.create({
        data: { dolazakId, uloga: "ZNR", vrsta: "ZNR_NALAZ", opis: "Upisati nalaz medicine rada", rok: rokNalaza },
      });
    await zapisi(tx, k, "uputnica poslana", "ZnrZapis", z.id, { termin: termin ? hrDatum(termin) : null });
  });
}

/** T3: ZNR upiše nalaz. Sposoban → zadatak HROPS-u. Nije sposoban → stop i obavijest odjelima. */
export async function znrUpisiNalaz(dolazakId: string, nalaz: Nalaz, k: Prijavljen) {
  const danas = danasFn();
  await db.$transaction(async (tx) => {
    const z = await tx.znrZapis.findUniqueOrThrow({ where: { dolazakId }, include: { dolazak: true } });
    if (z.nalaz) throw new Error("Nalaz je već upisan.");
    await tx.znrZapis.update({ where: { dolazakId }, data: { nalaz, datumNalaza: danas, uputnicaPoslana: z.uputnicaPoslana ?? danas } });
    await zatvoriZadatke(tx, dolazakId, "ZNR_UPUTNICA", k);
    await zatvoriZadatke(tx, dolazakId, "ZNR_NALAZ", k);
    // Ostali vide samo da/ne, nikad sam nalaz.
    await zapisi(tx, k, "upisan nalaz", "ZnrZapis", z.id); // bez sadržaja nalaza u reviziji
    const d = z.dolazak;
    if (nalaz === "NIJE_SPOSOBAN") {
      await tx.dolazak.update({ where: { id: dolazakId }, data: { znrStatus: "STOP", faza: "ODUSTAO" } });
      await tx.zadatak.create({
        data: {
          dolazakId,
          uloga: "HROPS",
          vrsta: "HROPS_STOP",
          opis: "ZNR: nije sposoban. Obavijestiti odjele, stornirati pripremu, TAS natrag na selekciju",
          rok: danas,
        },
      });
      await posaljiEmail(tx, {
        od: "Onboarding sustav",
        za: "IT, Nabava, TAS",
        predmet: `Stop: dolazak ${d.imePrezime} se ne nastavlja`,
        tijelo: `Dolazak ${d.imePrezime} (${d.pozicija}, ${d.odjel}) planiran za ${hrDatum(d.prviDan)} se ne nastavlja.\nMolimo stornirati pripremu opreme i pristupa. TAS: pozicija se vraća na selekciju.`,
        dolazakId,
      });
    } else {
      await tx.dolazak.update({ where: { id: dolazakId }, data: { znrStatus: "ZELENO" } });
      await otvoriZadatakZaposliti(tx, dolazakId, d.poduzeceId, danas);
    }
  });
}

/** T4: HROPS potvrdi zapošljavanje u HR+. Otvaraju se zadaci voditelju, IT-u i Nabavi. */
export async function hropsPotvrdiZaposlenje(dolazakId: string, k: Prijavljen) {
  const danas = danasFn();
  await db.$transaction(async (tx) => {
    const d = await tx.dolazak.findUniqueOrThrow({ where: { id: dolazakId } });
    if (d.znrStatus !== "ZELENO") throw new Error("Bez zelenog svjetla ZNR-a nema zapošljavanja.");
    if (d.faza !== "PRIPREMA") throw new Error("Zapošljavanje je već potvrđeno.");
    await tx.dolazak.update({ where: { id: dolazakId }, data: { faza: "ZAPOSLEN" } });
    await zatvoriZadatke(tx, dolazakId, "HROPS_ZAPOSLITI", k);
    const dana = await rok(tx, "voditelj_radnih_dana", d.poduzeceId);
    const rokVoditelja = dodajRadneDane(danas, dana);
    const prije = dodajDane(d.prviDan, -1);
    await tx.zadatak.createMany({
      data: [
        { dolazakId, uloga: "VODITELJ", vrsta: "VODITELJ_PODACI", opis: "Dodijeliti mentora i buddyja, upisati smjenu, vrijeme i mjesto javljanja te tko dočekuje", rok: rokVoditelja },
        { dolazakId, uloga: "IT_NABAVA", vrsta: "IT_PRISTUPI", opis: "IT: korisnički račun, oprema, role i pristupi", rok: prije },
        { dolazakId, uloga: "IT_NABAVA", vrsta: "NABAVA_OPREMA", opis: "Nabava: radna i zaštitna oprema" + (d.posebniRizik ? " (posebni rizik)" : ""), rok: prije },
      ],
    });
    await posaljiEmail(tx, {
      od: "Onboarding sustav",
      za: `${d.voditeljIme} <${d.voditeljEmail}>`,
      predmet: `Potrebno: mentor i buddy za ${d.imePrezime} (dolazi ${hrDatum(d.prviDan)})`,
      tijelo: `Poštovani/a ${d.voditeljIme},\n\n${d.imePrezime} počinje raditi ${hrDatum(d.prviDan)} na poziciji ${d.pozicija} (${d.odjel}).\n\nMolimo u aplikaciji do ${hrDatum(rokVoditelja)}:\n1. dodijelite mentora i buddyja\n2. upišite smjenu, vrijeme i mjesto javljanja te tko dočekuje\n\nAko podaci ne budu upisani, zadatak preuzima HRBP.`,
      dolazakId,
    });
    await zapisi(tx, k, "zapošljavanje potvrđeno", "Dolazak", dolazakId);
  });
}

/** Općenito zatvaranje zadatka (označi gotovim) iz „Moji zadaci”. */
export async function zatvoriZadatak(zadatakId: string, k: Prijavljen) {
  await db.$transaction(async (tx) => {
    const z = await tx.zadatak.findUniqueOrThrow({ where: { id: zadatakId } });
    if (z.status !== "OTVOREN") return;
    await tx.zadatak.update({ where: { id: zadatakId }, data: { status: "GOTOV", zavrsioId: k.id, zavrsioIme: k.imePrezime, zavrseno: new Date() } });
    await zapisi(tx, k, "zadatak gotov", "Zadatak", zadatakId, { vrsta: z.vrsta });
  });
}
