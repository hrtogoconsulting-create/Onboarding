import { describe, it, expect } from "vitest";
import { provjeriCsv, rastaviCsv, CSV_ZAGLAVLJE } from "@/lib/csv";
import { danUtc } from "@/lib/datumi";

const S = () => ({
  poduzeca: [
    { id: "p1", naziv: "M SAN Logistika", kratica: "MSL" },
    { id: "p2", naziv: "MR servis", kratica: "MRS" },
  ],
  pozicije: [{ naziv: "Vozač", posebniRizik: true }],
  postojeci: new Set<string>(["MSL-1|p1|2027-01-20"]),
  danas: danUtc(2027, 1, 4),
});
const red = (o: Partial<Record<string, string>> = {}) => {
  const v = {
    kadrovski_kljuc: "MSL-9", ime_prezime: "Ana Test", oib: "69435151530", poduzece: "M SAN Logistika",
    pozicija: "Skladišni radnik", odjel: "Skladište", voditelj: "Marko", voditelj_email: "m@demo.hr",
    email_zaposlenika: "a@demo.hr", prvi_dan: "15. 1. 2027.", posebni_rizik: "da", ...o,
  };
  return CSV_ZAGLAVLJE.split(";").map((k) => v[k as keyof typeof v]).join(";");
};
const provjeri = (...r: string[]) => provjeriCsv([CSV_ZAGLAVLJE, ...r].join("\n"), S());

describe("CSV uvoz", () => {
  it("prihvaća ispravan red", () => {
    const { redovi } = provjeri(red());
    expect(redovi[0].greske).toEqual([]);
    expect(redovi[0].posebniRizik).toBe(true);
    expect(redovi[0].poduzeceId).toBe("p1");
    expect(redovi[0].prviDan?.toISOString().slice(0, 10)).toBe("2027-01-15");
  });
  it("odbija OIB koji nema 11 znamenki", () => {
    expect(provjeri(red({ oib: "1234" })).redovi[0].greske).toContain("OIB mora imati 11 znamenki");
    expect(provjeri(red({ oib: "1234567890a" })).redovi[0].greske).toContain("OIB mora imati 11 znamenki");
  });
  it("upozorava (ali ne odbija) kad kontrolna znamenka OIB-a ne odgovara", () => {
    const r = provjeri(red({ oib: "12345678901" })).redovi[0];
    expect(r.greske).toEqual([]);
    expect(r.upozorenja.join()).toMatch(/kontrolna znamenka/);
  });
  it("odbija poduzeće koje nije s popisa, a prihvaća kraticu", () => {
    expect(provjeri(red({ poduzece: "Neko d.o.o." })).redovi[0].greske.join()).toMatch(/nije s popisa/);
    expect(provjeri(red({ poduzece: "msl" })).redovi[0].greske).toEqual([]);
  });
  it("odbija nevaljan datum", () => {
    expect(provjeri(red({ prvi_dan: "31. 2. 2027." })).redovi[0].greske).toContain("prvi dan nije valjan datum");
    expect(provjeri(red({ prvi_dan: "2027-01-15" })).redovi[0].greske).toEqual([]);
  });
  it("odbija red koji je već uvezen i duplikat u datoteci", () => {
    expect(provjeri(red({ kadrovski_kljuc: "MSL-1", prvi_dan: "20.1.2027" })).redovi[0].greske).toContain("već je uvezen");
    const { redovi } = provjeri(red(), red());
    expect(redovi[1].greske).toContain("isti red se ponavlja u datoteci");
  });
  it("prazan posebni rizik uzima iz tablice pozicija", () => {
    const r = provjeri(red({ pozicija: "Vozač", posebni_rizik: "" })).redovi[0];
    expect(r.posebniRizik).toBe(true);
    expect(r.greske).toEqual([]);
  });
  it("javlja stupce koji nedostaju", () => {
    const r = provjeriCsv("ime;prezime\nA;B", S());
    expect(r.greskaDatoteke).toMatch(/nedostaju stupci/);
  });
  it("podržava navodnike, zarez kao separator i BOM", () => {
    expect(rastaviCsv('﻿a;"b;c";"d ""x"""\n1;2;3')).toEqual([["a", "b;c", 'd "x"'], ["1", "2", "3"]]);
    expect(rastaviCsv("a,b\r\n1,2\r\n")).toEqual([["a", "b"], ["1", "2"]]);
  });
});
