"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { Nalaz } from "@prisma/client";
import { zahtijevaj } from "@/lib/auth";
import { parsirajDatum } from "@/lib/datumi";
import { znrUpisiNalaz, znrUputnicaPoslana } from "@/lib/tokovi";

const NALAZI: Nalaz[] = ["SPOSOBAN", "SPOSOBAN_UZ_OGRANICENJE", "NIJE_SPOSOBAN"];
const natrag = (k: "ok" | "greska", t: string) => redirect(`/znr?${k}=${encodeURIComponent(t)}`);

export async function uputnicaPoslana(fd: FormData) {
  const k = await zahtijevaj("znr");
  const t = String(fd.get("termin") ?? "");
  const termin = t ? parsirajDatum(t) : null;
  if (t && !termin) natrag("greska", "Termin pregleda nije valjan datum.");
  try { await znrUputnicaPoslana(String(fd.get("dolazakId")), termin, k); }
  catch (e) { natrag("greska", (e as Error).message); }
  revalidatePath("/", "layout");
  natrag("ok", "Uputnica je označena kao poslana.");
}

export async function upisiNalaz(fd: FormData) {
  const k = await zahtijevaj("znr");
  const n = String(fd.get("nalaz")) as Nalaz;
  if (!NALAZI.includes(n)) natrag("greska", "Odaberite nalaz.");
  try { await znrUpisiNalaz(String(fd.get("dolazakId")), n, k); }
  catch (e) { natrag("greska", (e as Error).message); }
  revalidatePath("/", "layout");
  natrag("ok", n === "NIJE_SPOSOBAN"
    ? "Nalaz upisan: nije sposoban. HROPS je dobio zadatak, a IT, Nabava i TAS obavijest (testni način)."
    : "Nalaz upisan. HROPS je dobio zadatak „zaposliti u HR+”.");
}
