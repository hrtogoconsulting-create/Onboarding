import { db } from "./db";
import { provjeriCsv, type ProvjerenRed } from "./csv";
import { danas as danasFn, dodajMjesece, dodajRadneDane, iso } from "./datumi";
import { rok } from "./rokovi";
import { zapisi } from "./revizija";
import { posaljiEmail } from "./email";
import { otvoriZadatakZaposliti } from "./tokovi";
import type { Prijavljen } from "./auth";

export async function sifrarniciZaUvoz() {
  const [poduzeca, pozicije, postojeci] = await Promise.all([
    db.poduzece.findMany({ where: { aktivno: true }, select: { id: true, naziv: true, kratica: true } }),
    db.pozicija.findMany({ select: { naziv: true, posebniRizik: true } }),
    db.dolazak.findMany({ select: { kadrovskiKljuc: true, poduzeceId: true, prviDan: true } }),
  ]);
  return {
    poduzeca,
    pozicije,
    postojeci: new Set(postojeci.map((d) => `${d.kadrovskiKljuc}|${d.poduzeceId}|${iso(d.prviDan)}`)),
    danas: danasFn(),
  };
}

export async function pregledUvoza(tekst: string) {
  return provjeriCsv(tekst, await sifrarniciZaUvoz());
}

/**
 * T1: HROPS uveze CSV. Za svaki ispravan red: zapis dolaska, ZNR zapis (s OIB-om),
 * ZNR zadatak (ako je posebni rizik) ili odmah zeleno svjetlo i zadatak HROPS-u.
 * Redovi s greškom se ne uvoze.
 */
export async function uvezi(tekst: string, datoteka: string, k: Prijavljen) {
  const { redovi, greskaDatoteke } = await pregledUvoza(tekst);
  if (greskaDatoteke) return { uvezeno: 0, greske: [{ broj: 1, greske: [greskaDatoteke] }] };
  const ispravni = redovi.filter((r) => r.greske.length === 0);
  const neispravni = redovi.filter((r) => r.greske.length > 0).map((r) => ({ broj: r.broj, ime: r.podaci.ime_prezime, greske: r.greske }));

  const danas = danasFn();
  await db.$transaction(async (tx) => {
    const u = await tx.uvoz.create({
      data: { datoteka, uvezaoId: k.id, uvezaoIme: k.imePrezime, redova: redovi.length, uvezeno: ispravni.length, greske: neispravni },
    });
    for (const r of ispravni) await uveziRed(tx, r, u.id, danas, k);
    await zapisi(tx, k, "uvoz CSV", "Uvoz", u.id, { datoteka, redova: redovi.length, uvezeno: ispravni.length });
  });
  return { uvezeno: ispravni.length, greske: neispravni };
}

type Tx = Parameters<Parameters<typeof db.$transaction>[0]>[0];

async function uveziRed(tx: Tx, r: ProvjerenRed, uvozId: string, danas: Date, k: Prijavljen) {
  const p = r.podaci;
  const poduzeceId = r.poduzeceId!;
  const prviDan = r.prviDan!;
  const mjeseci = await rok(tx, "probni_mjeseci", poduzeceId);
  const d = await tx.dolazak.create({
    data: {
      kadrovskiKljuc: p.kadrovski_kljuc,
      imePrezime: p.ime_prezime,
      poduzeceId,
      pozicija: p.pozicija,
      odjel: p.odjel,
      voditeljIme: p.voditelj,
      voditeljEmail: p.voditelj_email.toLowerCase(),
      emailZaposlenika: p.email_zaposlenika.toLowerCase(),
      prviDan,
      krajProbnog: dodajMjesece(prviDan, mjeseci),
      posebniRizik: r.posebniRizik,
      znrStatus: r.posebniRizik ? "CEKA" : "ZELENO",
      uvozId,
    },
  });
  // OIB ide SAMO u ZNR zapis.
  await tx.znrZapis.create({ data: { dolazakId: d.id, oib: p.oib, posebniRizik: r.posebniRizik } });
  await zapisi(tx, k, "kreiran iz uvoza", "Dolazak", d.id, { kadrovskiKljuc: p.kadrovski_kljuc });

  if (r.posebniRizik) {
    const dana = await rok(tx, "uputnica_radnih_dana", poduzeceId);
    await tx.zadatak.create({
      data: {
        dolazakId: d.id,
        uloga: "ZNR",
        vrsta: "ZNR_UPUTNICA",
        opis: "Poslati uputnicu medicini rada (posao s posebnim rizikom)",
        rok: dodajRadneDane(danas, dana),
      },
    });
    await posaljiEmail(tx, {
      od: "Onboarding sustav",
      za: "ZNR odjel",
      predmet: `Novi zaposlenik u ZNR slotu: ${p.ime_prezime}`,
      tijelo: `U ZNR slotu je novi zaposlenik s poslom s posebnim rizikom.\n\nPozicija: ${p.pozicija}\nPrvi dan: ${p.prvi_dan}\n\nOIB i ostali podaci su u aplikaciji, u ZNR slotu.`,
      dolazakId: d.id,
    });
  } else {
    await otvoriZadatakZaposliti(tx, d.id, poduzeceId, danas);
  }
}
