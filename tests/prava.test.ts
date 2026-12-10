import { describe, it, expect } from "vitest";
import { smijeEkran, filterDolazaka, filterZadataka, ekraniZa, smijeZatvoritiZadatak } from "@/lib/prava";

describe("prava pristupa", () => {
  it("ZNR slot vidi samo ZNR", () => {
    expect(smijeEkran(["ZNR"], "znr")).toBe(true);
    for (const u of ["HROPS", "HRBP", "VODITELJ", "IT_NABAVA", "MENTOR", "ZAPOSLENIK"] as const)
      expect(smijeEkran([u], "znr")).toBe(false);
  });
  it("uvoz CSV-a smiju HROPS i HRBP", () => {
    expect(smijeEkran(["HROPS"], "uvoz")).toBe(true);
    expect(smijeEkran(["HRBP"], "uvoz")).toBe(true);
    expect(smijeEkran(["VODITELJ"], "uvoz")).toBe(false);
  });
  it("voditelj vidi samo svoje dolaske, ZNR i IT nijedan", () => {
    expect(filterDolazaka({ email: "m@x.hr", uloge: ["VODITELJ"] })).toEqual({
      OR: [{ voditeljEmail: { equals: "m@x.hr", mode: "insensitive" } }],
    });
    expect(filterDolazaka({ email: "z@x.hr", uloge: ["ZNR"] })).toBeNull();
    expect(filterDolazaka({ email: "i@x.hr", uloge: ["IT_NABAVA"] })).toBeNull();
    expect(filterDolazaka({ email: "h@x.hr", uloge: ["HRBP"] })).toEqual({});
  });
  it("zaposlenik nema zadatke ni postavke", () => {
    expect(filterZadataka({ email: "a@x.hr", uloge: ["ZAPOSLENIK"] })).toBeNull();
    expect(ekraniZa(["ZAPOSLENIK"])).toEqual(["dolasci"]);
  });
  it("HRBP ne može zatvarati ZNR zadatke", () => {
    expect(smijeZatvoritiZadatak(["HRBP"], "ZNR")).toBe(false);
    expect(smijeZatvoritiZadatak(["HRBP"], "VODITELJ")).toBe(true);
  });
});
