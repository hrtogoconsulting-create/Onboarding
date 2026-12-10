import Link from "next/link";
import { zahtijevaj } from "@/lib/auth";
import { db } from "@/lib/db";
import { dolasciZa } from "@/lib/dolasci";
import { vidiSveDolaske, ZNR_STATUS_TEKST } from "@/lib/prava";
import { danas as danasFn, dodajDane, hrDatum } from "@/lib/datumi";
import { svjetloDolaska } from "@/lib/semafor";
import { Semafor } from "@/components/Semafor";

const FAZA = { PRIPREMA: "Priprema dolaska", ZAPOSLEN: "Zaposlen, priprema 1. dana", ONBOARDING: "Onboarding", ZATVOREN: "Zatvoreno", ODUSTAO: "Stop" } as const;
const RANG = { r: 0, y: 1, g: 2 };

export default async function Dolasci({ searchParams }: { searchParams: Promise<{ p?: string; s?: string }> }) {
  const k = await zahtijevaj("dolasci");
  const { p, s: filterBoje } = await searchParams;
  const danas = danasFn();
  const sve = vidiSveDolaske(k.uloge);
  const poduzeca = sve ? await db.poduzece.findMany({ orderBy: { naziv: "asc" } }) : [];
  const dolasci = await dolasciZa(k, {
    prviDan: { gte: dodajDane(danas, -150) },
    ...(p ? { poduzeceId: p } : {}),
  });
  const redovi = dolasci
    .map((d) => ({ d, l: svjetloDolaska(d, d.zadaci, danas) }))
    .filter((x) => !filterBoje || x.l.boja === filterBoje)
    .sort((a, b) => RANG[a.l.boja] - RANG[b.l.boja] || +a.d.prviDan - +b.d.prviDan);
  const n = { r: 0, y: 0, g: 0 };
  dolasci.forEach((d) => n[svjetloDolaska(d, d.zadaci, danas).boja]++);

  return (
    <>
      <div className="stats">
        <div><b className="t-bad">{n.r}</b><span>crveno: treba akcija</span></div>
        <div><b className="t-warn">{n.y}</b><span>žuto: u pripremi</span></div>
        <div><b className="t-ok">{n.g}</b><span>zeleno: sve na vrijeme</span></div>
        <div><b>{dolasci.filter((d) => d.prviDan > danas).length}</b><span>dolazaka koji tek dolaze</span></div>
      </div>
      <div className="panel">
        <h2>{k.uloge.includes("ZAPOSLENIK") && !sve ? "Moj onboarding" : "Dolasci"}</h2>
        <form className="bar">
          {sve && (
            <select name="p" defaultValue={p ?? ""} aria-label="Poduzeće">
              <option value="">Sva poduzeća</option>
              {poduzeca.map((x) => <option key={x.id} value={x.id}>{x.naziv}</option>)}
            </select>
          )}
          <select name="s" defaultValue={filterBoje ?? ""} aria-label="Semafor">
            <option value="">Svi semafori</option>
            <option value="r">Samo crveno</option>
            <option value="y">Samo žuto</option>
            <option value="g">Samo zeleno</option>
          </select>
          <button className="ghost">Filtriraj</button>
        </form>
        <div className="scroll">
          <table className="stack">
            <thead><tr><th>Semafor</th><th>Zaposlenik</th><th>Poduzeće</th><th>Prvi dan</th><th>ZNR</th><th>Faza</th></tr></thead>
            <tbody>
              {redovi.map(({ d, l }) => (
                <tr key={d.id}>
                  <td><Semafor s={l} /></td>
                  <td>
                    <Link href={`/dolasci/${d.id}`}><b>{d.imePrezime}</b></Link><br />
                    <small className="t-mute">{d.pozicija} · {d.odjel}</small><br />
                    <small className={l.boja === "r" ? "t-bad" : "t-mute"}>{l.razlog}</small>
                  </td>
                  <td>{d.poduzece.naziv}</td>
                  <td className="nw">{hrDatum(d.prviDan)}</td>
                  <td>{ZNR_STATUS_TEKST[d.znrStatus]}</td>
                  <td>{FAZA[d.faza]}</td>
                </tr>
              ))}
              {!redovi.length && <tr><td colSpan={6} className="note">Nema dolazaka.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
