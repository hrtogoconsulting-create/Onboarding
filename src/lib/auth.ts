import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import type { Uloga } from "@prisma/client";
import { db } from "./db";
import { smijeEkran, type Ekran } from "./prava";

const KOLACIC = "onb_sesija";
const TRAJANJE_H = 12;

export interface Prijavljen {
  id: string;
  email: string;
  imePrezime: string;
  uloge: Uloga[];
}

const hash = (t: string) => createHash("sha256").update(t).digest("hex");

// Jednostavna zaštita od pogađanja lozinke: 8 neuspjelih pokušaja po emailu u 15 minuta.
const neuspjeli = new Map<string, number[]>();
function previseNeuspjelih(email: string) {
  const sad = Date.now();
  const l = (neuspjeli.get(email) ?? []).filter((t) => sad - t < 15 * 60_000);
  neuspjeli.set(email, l);
  return l.length >= 8;
}

export async function prijavi(email: string, lozinka: string): Promise<"ok" | "pogresno" | "blokirano"> {
  const e = email.trim().toLowerCase();
  if (previseNeuspjelih(e)) return "blokirano";
  const k = await db.korisnik.findUnique({ where: { email: e } });
  const ok = k && k.aktivan && (await bcrypt.compare(lozinka, k.lozinkaHash));
  if (!ok) {
    neuspjeli.get(e)?.push(Date.now()) ?? neuspjeli.set(e, [Date.now()]);
    return "pogresno";
  }
  neuspjeli.delete(e);
  const token = randomBytes(32).toString("base64url");
  const istjece = new Date(Date.now() + TRAJANJE_H * 3600_000);
  await db.sesija.create({ data: { tokenHash: hash(token), korisnikId: k.id, istjece } });
  (await cookies()).set(KOLACIC, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: istjece,
  });
  return "ok";
}

export async function odjavi() {
  const c = await cookies();
  const t = c.get(KOLACIC)?.value;
  if (t) await db.sesija.deleteMany({ where: { tokenHash: hash(t) } });
  c.delete(KOLACIC);
}

export async function trenutni(): Promise<Prijavljen | null> {
  const t = (await cookies()).get(KOLACIC)?.value;
  if (!t) return null;
  const s = await db.sesija.findUnique({ where: { tokenHash: hash(t) }, include: { korisnik: true } });
  if (!s || s.istjece < new Date() || !s.korisnik.aktivan) return null;
  const { id, email, imePrezime, uloge } = s.korisnik;
  return { id, email, imePrezime, uloge };
}

/** Za stranice i akcije: traži prijavu i (opcionalno) pravo na ekran. */
export async function zahtijevaj(ekran?: Ekran): Promise<Prijavljen> {
  const k = await trenutni();
  if (!k) redirect("/prijava");
  if (ekran && !smijeEkran(k.uloge, ekran)) redirect("/zabranjeno");
  return k;
}

export const hashLozinke = (l: string) => bcrypt.hash(l, 10);
