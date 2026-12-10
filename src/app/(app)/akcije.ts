"use server";
import { redirect } from "next/navigation";
import { odjavi } from "@/lib/auth";

export async function odjava() {
  await odjavi();
  redirect("/prijava");
}
