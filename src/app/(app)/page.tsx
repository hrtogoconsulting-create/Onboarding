import { redirect } from "next/navigation";
import { zahtijevaj } from "@/lib/auth";
import { pocetniEkran } from "@/lib/prava";

export default async function Pocetna() {
  const k = await zahtijevaj();
  redirect("/" + pocetniEkran(k.uloge));
}
