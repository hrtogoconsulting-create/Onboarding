import Link from "next/link";
import { zahtijevaj } from "@/lib/auth";
import { db } from "@/lib/db";
import { filterZadataka, NAZIV_ULOGE, smijeZatvoritiZadatak, smijeEkran } from "@/lib/prava";
import { danas as danasFn, hrDatum } from "@/lib/datumi";
import { svjetloZadatka } from "@/lib/semafor";
import { Semafor } from "@/components/Semafor";
import { oznaciGotovo, potvrdiZaposlenje } from "./akcije";

// Zadaci koji se zatvaraju posebnom radnjom, a ne gumbom „Gotovo”.
const POSEBNI = new Set(["ZNR_UPUTNICA", "ZNR_NALAZ", "HROPS_ZAPOSLITI"]);
const RANG = { r: 0, y: 1, g: 2 };

export default async function Zadaci({ searchParams }: { searchParams: Promise<{ ok?: string; greska?: string }> }) {
  const k = await zahtijevaj("zadaci");
  const { ok, greska } = await searchParams;
  const f = filterZadataka(k);
  const danas = danasFn();
  const zadaci = f
    ? await db.zadatak.findMany({
        where: { ...f, status: "OTVOREN" },
        include: { dolazak: { include: { poduzece: true } } },
        orderBy: { rok: "asc" },
      })
    : [];
  const s = zadaci
    .map((z) => ({ z, l: svjetloZadatka(z, danas) }))
    .sort((a, b) => RANG[a.l.boja] - RANG[b.l.boja] || +a.z.rok - +b.z.rok);
  const n = { r: 0, y: 0, g: 0 };
  s.forEach((x) => n[x.l.boja]++);
  const vidiDolaske = smijeEkran(k.uloge, "dolasci");

  return (
    <>
      {ok && <div className="poruka">{ok}</div>}
      {greska && <div className="poruka greska">{greska}</div>}
      <div className="stats">
        <div><b className="t-bad">{n.r}</b><span>crveno: prošao rok ili stop</span></div>
        <div><b className="t-warn">{n.y}</b><span>žuto: čeka, rok nije prošao</span></div>
        <div><b>{s.length}</b><span>otvorenih zadataka</span></div>
      </div>
      <div className="panel">
        <h2>Moji zadaci</h2>
        <p className="note" style={{ marginTop: -6 }}>
          Svaka uloga vidi samo svoje zadatke. Kad netko završi svoj korak, sljedeći zadatak sam se otvara idućoj ulozi.
        </p>
        <div className="scroll">
          <table className="stack">
            <thead><tr><th></th><th>Zadatak</th><th>Zaposlenik</th><th>Uloga</th><th>Rok</th><th></th></tr></thead>
            <tbody>
              {s.map(({ z, l }) => (
                <tr key={z.id}>
                  <td><Semafor s={l} /></td>
                  <td>{z.opis}</td>
                  <td>
                    {vidiDolaske ? <Link href={`/dolasci/${z.dolazakId}`}><b>{z.dolazak.imePrezime}</b></Link> : <b>{z.dolazak.imePrezime}</b>}
                    <br /><small className="t-mute">{z.dolazak.pozicija}, {z.dolazak.poduzece.naziv}</small>
                  </td>
                  <td className="nw">{NAZIV_ULOGE[z.uloga]}</td>
                  <td className={`nw ${l.boja === "r" ? "t-bad" : ""}`}>{hrDatum(z.rok)}</td>
                  <td>
                    <div className="akcije">
                      {z.vrsta.startsWith("ZNR_") && k.uloge.includes("ZNR") && <Link className="btn ghost sm" href="/znr">Otvori ZNR slot</Link>}
                      {z.vrsta === "HROPS_ZAPOSLITI" && k.uloge.includes("HROPS") && (
                        <form action={potvrdiZaposlenje}><input type="hidden" name="dolazakId" value={z.dolazakId} /><button className="sm">Zaposlen u HR+</button></form>
                      )}
                      {!POSEBNI.has(z.vrsta) && smijeZatvoritiZadatak(k.uloge, z.uloga) && (
                        <form action={oznaciGotovo}><input type="hidden" name="id" value={z.id} /><button className="ghost sm">Gotovo</button></form>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!s.length && <tr><td colSpan={6} className="note">Nema otvorenih zadataka.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
