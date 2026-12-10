import { describe, it, expect } from "vitest";
import { svjetloZnr, svjetloDolaska, svjetloZadatka } from "@/lib/semafor";
import { danUtc, dodajRadneDane, jeRadniDan, radnihDanaIzmedu } from "@/lib/datumi";

const D = danUtc(2027, 1, 13); // srijeda
const z = (o = {}) => ({ posebniRizik: true, zaprimljeno: D, uputnicaPoslana: null, termin: null, nalaz: null, ...o });

describe("radni dani", () => {
  it("preskaču vikend i praznike", () => {
    expect(jeRadniDan(danUtc(2027, 1, 6))).toBe(false); // Sveta tri kralja
    expect(jeRadniDan(danUtc(2027, 3, 29))).toBe(false); // Uskrsni ponedjeljak 2027.
    expect(dodajRadneDane(danUtc(2027, 1, 15), 1)).toEqual(danUtc(2027, 1, 18)); // petak → ponedjeljak
    expect(radnihDanaIzmedu(danUtc(2027, 1, 15), danUtc(2027, 1, 18))).toBe(1);
  });
});

describe("ZNR semafor", () => {
  it("žuto dok se uputnica priprema", () => expect(svjetloZnr(z(), danUtc(2027, 2, 1), D).boja).toBe("y"));
  it("crveno kad uputnica nije poslana u 1 radnom danu", () =>
    expect(svjetloZnr(z(), danUtc(2027, 2, 1), danUtc(2027, 1, 15)).boja).toBe("r"));
  it("crveno kad nalaz kasni više od 48 h", () =>
    expect(svjetloZnr(z({ uputnicaPoslana: D, termin: D }), danUtc(2027, 2, 1), danUtc(2027, 1, 16)).boja).toBe("r"));
  it("crveno kad su do prvog dana 3 dana ili manje bez zelenog svjetla", () =>
    expect(svjetloZnr(z({ uputnicaPoslana: D }), danUtc(2027, 1, 16), D).boja).toBe("r"));
  it("zeleno kad je sposoban ili pregled ne treba", () => {
    expect(svjetloZnr(z({ nalaz: "SPOSOBAN" }), D, D).boja).toBe("g");
    expect(svjetloZnr(z({ posebniRizik: false }), D, D).boja).toBe("g");
  });
  it("crveno kad nije sposoban", () => expect(svjetloZnr(z({ nalaz: "NIJE_SPOSOBAN" }), D, D).boja).toBe("r"));
});

describe("semafor zaposlenika = najgori otvoreni korak", () => {
  const zad = (status: "OTVOREN" | "GOTOV", rok: Date) => ({ status, rok, opis: "x" });
  it("zadatak", () => {
    expect(svjetloZadatka(zad("GOTOV", danUtc(2027, 1, 1)), D).boja).toBe("g");
    expect(svjetloZadatka(zad("OTVOREN", danUtc(2027, 1, 12)), D).boja).toBe("r");
    expect(svjetloZadatka(zad("OTVOREN", D), D).boja).toBe("y");
  });
  it("dolazak", () => {
    const d = { prviDan: danUtc(2027, 2, 1), znrStatus: "ZELENO" as const, faza: "PRIPREMA" };
    expect(svjetloDolaska(d, [], D).boja).toBe("g");
    expect(svjetloDolaska(d, [zad("OTVOREN", danUtc(2027, 1, 20))], D).boja).toBe("y");
    expect(svjetloDolaska(d, [zad("OTVOREN", danUtc(2027, 1, 20)), zad("OTVOREN", danUtc(2027, 1, 10))], D).boja).toBe("r");
    expect(svjetloDolaska({ ...d, znrStatus: "STOP" }, [], D).boja).toBe("r");
    expect(svjetloDolaska({ ...d, znrStatus: "CEKA", prviDan: danUtc(2027, 1, 15) }, [], D).boja).toBe("r");
  });
});
