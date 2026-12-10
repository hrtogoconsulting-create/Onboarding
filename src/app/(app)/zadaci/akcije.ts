"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { zahtijevaj } from "@/lib/auth";
import { db } from "@/lib/db";
import { filterZadataka, smijeZatvoritiZadatak } from "@/lib/prava";
import { hropsPotvrdiZaposlenje, zatvoriZadatak } from "@/lib/tokovi";

const poruka = (put: string, kljuc: "ok" | "greska", t: string) => redirect(`${put}?${kljuc}=${encodeURIComponent(t)}`);

export async function oznaciGotovo(fd: FormData) {
  const k = await zahtijevaj("zadaci");
  const id = String(fd.get("id"));
  const f = filterZadataka(k);
  const z = f ? await db.zadatak.findFirst({ where: { id, ...f } }) : null;
  if (!z || !smijeZatvoritiZadatak(k.uloge, z.uloga)) poruka("/zadaci", "greska", "Ovaj zadatak ne možete zatvoriti.");
  await zatvoriZadatak(id, k);
  revalidatePath("/zadaci");
  poruka("/zadaci", "ok", "Zadatak je označen kao gotov.");
}

export async function potvrdiZaposlenje(fd: FormData) {
  const k = await zahtijevaj();
  const povratak = String(fd.get("povratak") ?? "/zadaci");
  if (!k.uloge.includes("HROPS")) poruka(povratak, "greska", "Zapošljavanje potvrđuje HROPS.");
  try {
    await hropsPotvrdiZaposlenje(String(fd.get("dolazakId")), k);
  } catch (e) {
    poruka(povratak, "greska", (e as Error).message);
  }
  revalidatePath("/", "layout");
  poruka(povratak, "ok", "Zapošljavanje potvrđeno. Voditelj, IT i Nabava dobili su zadatke, a voditelju je pripremljen email (testni način).");
}
