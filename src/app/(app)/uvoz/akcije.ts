"use server";
import { revalidatePath } from "next/cache";
import { zahtijevaj } from "@/lib/auth";
import { pregledUvoza, uvezi } from "@/lib/uvoz";
import { maskirajOib } from "@/lib/oib";
import { hrDatum } from "@/lib/datumi";

const MAX = 2_000_000; // 2 MB

export interface RedPregleda {
  broj: number; ime: string; pozicija: string; poduzece: string; prviDan: string;
  voditelj: string; oib: string; rizik: boolean; greske: string[]; upozorenja: string[];
}

export async function provjeri(tekst: string): Promise<{ redovi: RedPregleda[]; greska: string | null }> {
  await zahtijevaj("uvoz");
  if (tekst.length > MAX) return { redovi: [], greska: "Datoteka je prevelika (najviše 2 MB)." };
  const { redovi, greskaDatoteke } = await pregledUvoza(tekst);
  return {
    greska: greskaDatoteke,
    redovi: redovi.map((r) => ({
      broj: r.broj,
      ime: r.podaci.ime_prezime,
      pozicija: r.podaci.pozicija,
      poduzece: r.podaci.poduzece,
      prviDan: r.prviDan ? hrDatum(r.prviDan) : r.podaci.prvi_dan,
      voditelj: r.podaci.voditelj,
      oib: /^\d{11}$/.test(r.podaci.oib) ? maskirajOib(r.podaci.oib) : r.podaci.oib,
      rizik: r.posebniRizik,
      greske: r.greske,
      upozorenja: r.upozorenja,
    })),
  };
}

export async function potvrdiUvoz(tekst: string, datoteka: string) {
  const k = await zahtijevaj("uvoz");
  if (tekst.length > MAX) return { uvezeno: 0, greske: [{ broj: 0, greske: ["Datoteka je prevelika."] }] };
  // Server ponovno provjerava sve redove; ne vjeruje pregledu iz preglednika.
  const r = await uvezi(tekst, datoteka.slice(0, 200), k);
  revalidatePath("/", "layout");
  return r;
}
