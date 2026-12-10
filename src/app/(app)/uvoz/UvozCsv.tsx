"use client";
import { useState, useTransition } from "react";
import { provjeri, potvrdiUvoz, type RedPregleda } from "./akcije";

export function UvozCsv({ zaglavlje, primjer }: { zaglavlje: string; primjer: string }) {
  const [tekst, setTekst] = useState("");
  const [ime, setIme] = useState("");
  const [redovi, setRedovi] = useState<RedPregleda[]>([]);
  const [greska, setGreska] = useState<string | null>(null);
  const [rezultat, setRezultat] = useState<string | null>(null);
  const [radim, start] = useTransition();

  const ucitaj = (t: string, naziv: string) => {
    setTekst(t); setIme(naziv); setRezultat(null);
    start(async () => {
      const r = await provjeri(t);
      setRedovi(r.redovi); setGreska(r.greska);
    });
  };
  const ok = redovi.filter((r) => !r.greske.length).length;

  return (
    <div className="panel">
      <h2>Uvoz iz HR+ (CSV)</h2>
      <p className="note" style={{ marginTop: -6 }}>
        HROPS izveze nove zaposlenike iz HR+ i učita datoteku. Aplikacija provjeri svaki red. Za ispravan red otvara se
        zapis dolaska, a OIB odlazi samo u ZNR slot. Mentor, buddy, smjena i mjesto javljanja ne dolaze iz HR+, njih upisuje voditelj.
      </p>
      <div className="bar">
        <input type="file" accept=".csv,text/csv" aria-label="CSV datoteka"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) f.text().then((t) => ucitaj(t, f.name)); }} />
        <button className="ghost" type="button" onClick={() => ucitaj(primjer, "primjer.csv")}>Učitaj primjer</button>
        {radim && <span className="note">Provjeravam…</span>}
      </div>
      <pre className="kod">{zaglavlje}</pre>
      {rezultat && <div className="poruka">{rezultat}</div>}
      {greska && <div className="poruka greska">{greska}</div>}
      {redovi.length > 0 && (
        <>
          <div className="scroll">
            <table className="stack">
              <thead><tr><th>Red</th><th>Zaposlenik</th><th>Poduzeće</th><th>Prvi dan</th><th>Voditelj</th><th>OIB</th><th>ZNR</th><th>Provjera</th></tr></thead>
              <tbody>
                {redovi.map((r) => (
                  <tr key={r.broj}>
                    <td>{r.broj}</td>
                    <td><b>{r.ime || "—"}</b><br /><small className="t-mute">{r.pozicija}</small></td>
                    <td>{r.poduzece}</td>
                    <td className="nw">{r.prviDan}</td>
                    <td>{r.voditelj}</td>
                    <td className="nw">{r.oib}</td>
                    <td>{r.rizik ? "uputnica (posebni rizik)" : "pregled ne treba"}</td>
                    <td>
                      {r.greske.length
                        ? <span className="tag t-bad">{r.greske.join(", ")}</span>
                        : <span className="tag t-ok">Ispravno</span>}
                      {r.upozorenja.map((u) => <div key={u}><small className="t-warn">{u}</small></div>)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="bar" style={{ marginTop: 12 }}>
            <button disabled={!ok || radim} onClick={() => start(async () => {
              const r = await potvrdiUvoz(tekst, ime);
              setRedovi([]); setTekst("");
              setRezultat(`Uvezeno: ${r.uvezeno}. Nije uvezeno zbog greške: ${r.greske.length}.`);
            })}>Uvezi {ok} {ok === 1 ? "zaposlenika" : "zaposlenika"}</button>
            <span className="note">Redovi s greškom se ne uvoze; HROPS ih ispravlja u HR+ i ponovno izvozi.</span>
          </div>
        </>
      )}
    </div>
  );
}
