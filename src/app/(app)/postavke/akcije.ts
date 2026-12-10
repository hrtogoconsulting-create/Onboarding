"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { Uloga } from "@prisma/client";
import { z } from "zod";
import { zahtijevaj, hashLozinke } from "@/lib/auth";
import { db } from "@/lib/db";
import { zapisi } from "@/lib/revizija";
import { ZADANI_ROKOVI, type KljucRoka } from "@/lib/rokovi";

const natrag = (k: "ok" | "greska", t: string) => redirect(`/postavke?${k}=${encodeURIComponent(t)}`);
const ULOGE: Uloga[] = ["HROPS", "ZNR", "VODITELJ", "HRBP", "IT_NABAVA", "MENTOR", "ZAPOSLENIK"];

export async function spremiRok(fd: FormData) {
  const k = await zahtijevaj("postavke");
  const kljuc = String(fd.get("kljuc")) as KljucRoka;
  const poduzeceId = String(fd.get("poduzeceId") || "") || null;
  const dana = Number(fd.get("dana"));
  if (!(kljuc in ZADANI_ROKOVI) || !Number.isInteger(dana) || dana < 0 || dana > 365) natrag("greska", "Neispravan rok.");
  const postoji = await db.rok.findFirst({ where: { kljuc, poduzeceId } });
  if (postoji) await db.rok.update({ where: { id: postoji.id }, data: { dana } });
  else await db.rok.create({ data: { kljuc, poduzeceId, dana, opis: ZADANI_ROKOVI[kljuc].opis } });
  await zapisi(db, k, "promjena roka", "Rok", kljuc, { poduzeceId, dana });
  revalidatePath("/postavke");
  natrag("ok", "Rok je spremljen.");
}

export async function spremiPoziciju(fd: FormData) {
  const k = await zahtijevaj("postavke");
  const naziv = String(fd.get("naziv") ?? "").trim();
  if (!naziv) natrag("greska", "Upišite naziv pozicije.");
  const posebniRizik = fd.get("posebniRizik") === "on";
  const p = await db.pozicija.upsert({
    where: { naziv },
    update: { posebniRizik, lijecnickiPregled: posebniRizik },
    create: { naziv, posebniRizik, lijecnickiPregled: posebniRizik },
  });
  await zapisi(db, k, "pozicija spremljena", "Pozicija", p.id, { naziv, posebniRizik });
  revalidatePath("/postavke");
  natrag("ok", `Pozicija „${naziv}” je spremljena.`);
}

const NoviKorisnik = z.object({
  imePrezime: z.string().trim().min(3),
  email: z.email().transform((e) => e.toLowerCase()),
  lozinka: z.string().min(10, "Lozinka mora imati barem 10 znakova."),
  uloge: z.array(z.enum(ULOGE as [Uloga, ...Uloga[]])).min(1, "Odaberite barem jednu ulogu."),
});

export async function dodajKorisnika(fd: FormData) {
  const k = await zahtijevaj("postavke");
  const r = NoviKorisnik.safeParse({
    imePrezime: fd.get("imePrezime"), email: fd.get("email"), lozinka: fd.get("lozinka"), uloge: fd.getAll("uloge"),
  });
  if (!r.success) natrag("greska", r.error.issues[0]?.message ?? "Neispravan unos.");
  const v = r.data!;
  if (await db.korisnik.findUnique({ where: { email: v.email } })) natrag("greska", "Korisnik s tim emailom već postoji.");
  const n = await db.korisnik.create({
    data: { imePrezime: v.imePrezime, email: v.email, uloge: v.uloge, lozinkaHash: await hashLozinke(v.lozinka) },
  });
  await zapisi(db, k, "korisnik dodan", "Korisnik", n.id, { email: v.email, uloge: v.uloge });
  revalidatePath("/postavke");
  natrag("ok", `Korisnik ${v.imePrezime} je dodan.`);
}

export async function promijeniAktivnost(fd: FormData) {
  const k = await zahtijevaj("postavke");
  const id = String(fd.get("id"));
  if (id === k.id) natrag("greska", "Ne možete deaktivirati sami sebe.");
  const u = await db.korisnik.findUniqueOrThrow({ where: { id } });
  await db.korisnik.update({ where: { id }, data: { aktivan: !u.aktivan } });
  if (u.aktivan) await db.sesija.deleteMany({ where: { korisnikId: id } });
  await zapisi(db, k, u.aktivan ? "korisnik deaktiviran" : "korisnik aktiviran", "Korisnik", id);
  revalidatePath("/postavke");
  natrag("ok", "Spremljeno.");
}
