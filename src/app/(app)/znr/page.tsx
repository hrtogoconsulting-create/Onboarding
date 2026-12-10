import { zahtijevaj } from "@/lib/auth";
import { db } from "@/lib/db";
import { danas as danasFn, dodajDane, hrDatum, iso } from "@/lib/datumi";
import { svjetloZnr } from "@/lib/semafor";
import { Semafor } from "@/components/Semafor";
import { upisiNalaz, uputnicaPoslana } from "./akcije";

const NALAZ = { SPOSOBAN: "Sposoban", SPOSOBAN_UZ_OGRANICENJE: "Sposoban uz ograničenje", NIJE_SPOSOBAN: "Nije sposoban" } as const;
const RANG = { r: 0, y: 1, g: 2 };

export default async function ZnrSlot({ searchParams }: { searchParams: Promise<{ ok?: string; greska?: string }> }) {
  await zahtijevaj("znr"); // ZNR slot vidi samo ZNR
  const { ok, greska } = await searchParams;
  const danas = danasFn();
  const zapisi = await db.znrZapis.findMany({
    where: { OR: [{ nalaz: null }, { dolazak: { prviDan: { gte: dodajDane(danas, -30) } } }] },
    include: { dolazak: { include: { poduzece: true } } },
  });
  const redovi = zapisi
    .map((z) => ({ z, l: svjetloZnr(z, z.dolazak.prviDan, danas) }))
    .sort((a, b) => RANG[a.l.boja] - RANG[b.l.boja] || +a.z.dolazak.prviDan - +b.z.dolazak.prviDan);
  const n = { r: 0, y: 0, g: 0 };
  redovi.forEach((x) => n[x.l.boja]++);

  return (
    <>
      {ok && <div className="poruka">{ok}</div>}
      {greska && <div className="poruka greska">{greska}</div>}
      <div className="stats">
        <div><b className="t-bad">{n.r}</b><span>crveno: stopirano ili kasni, potrebna akcija</span></div>
        <div><b className="t-warn">{n.y}</b><span>žuto: čeka</span></div>
        <div><b className="t-ok">{n.g}</b><span>zeleno: odrađeno</span></div>
      </div>
      <div className="panel">
        <h2>ZNR slot: novi zaposlenici</h2>
        <p className="note" style={{ marginTop: -6 }}>
          Ovaj slot vidi samo ZNR. Svaki red nastaje automatski kad HROPS uveze CSV iz HR+. Kad ZNR upiše nalaz, HROPS dobiva
          zadatak „zaposliti u HR+”, a ostali vide samo „sposoban da/ne”. Bez zelenog svjetla HROPS ne može potvrditi zapošljavanje.
        </p>
        <div className="scroll">
          <table className="stack">
            <thead><tr><th>Semafor</th><th>Zaposlenik</th><th>OIB</th><th>Prvi dan</th><th>Pregled</th><th>Akcija</th></tr></thead>
            <tbody>
              {redovi.map(({ z, l }) => {
                const d = z.dolazak;
                return (
                  <tr key={z.id}>
                    <td><Semafor s={l} /></td>
                    <td>
                      <b>{d.imePrezime}</b><br />
                      <small className="t-mute">{d.pozicija}, {d.poduzece.naziv}</small><br />
                      <small className={l.boja === "r" ? "t-bad" : "t-mute"}>{l.razlog}</small>
                    </td>
                    <td className="nw">{z.oib}</td>
                    <td className="nw">{hrDatum(d.prviDan)}</td>
                    <td>
                      {z.posebniRizik ? (
                        <>Uputnica {z.uputnicaPoslana ? `poslana ${hrDatum(z.uputnicaPoslana)}` : "—"}<br />
                          Termin {hrDatum(z.termin)}<br />
                          {z.nalaz && <b>{NALAZ[z.nalaz]}</b>}</>
                      ) : "Nije potreban"}
                    </td>
                    <td>
                      {z.posebniRizik && !z.nalaz && (
                        <div className="akcije">
                          {!z.uputnicaPoslana && (
                            <form action={uputnicaPoslana}>
                              <input type="hidden" name="dolazakId" value={d.id} />
                              <label className="polje">Termin pregleda<input type="date" name="termin" min={iso(dodajDane(danas, -30))} /></label>
                              <button className="sm">Uputnica poslana</button>
                            </form>
                          )}
                          <form action={upisiNalaz}>
                            <input type="hidden" name="dolazakId" value={d.id} />
                            <select name="nalaz" aria-label="Nalaz" required defaultValue="">
                              <option value="" disabled>Upiši nalaz…</option>
                              <option value="SPOSOBAN">Sposoban</option>
                              <option value="SPOSOBAN_UZ_OGRANICENJE">Sposoban uz ograničenje</option>
                              <option value="NIJE_SPOSOBAN">Nije sposoban</option>
                            </select>
                            <button className="sm">Spremi nalaz</button>
                          </form>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!redovi.length && <tr><td colSpan={6} className="note">Nema zaposlenika u ZNR slotu.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="note">
          Pravila semafora: zeleno = odrađeno; žuto = čeka (uputnica u pripremi, čeka termin ili nalaz); crveno = stopirano ili kasni
          (uputnica nije poslana u 1 radnom danu, nalaz kasni više od 48 h, prvi dan za 3 dana ili manje bez zelenog svjetla, nije sposoban).
          Izrada uputnice u PDF-u i slanje medicini rada dolaze u fazi 2, kad stigne vaš obrazac uputnice.
        </p>
      </div>
    </>
  );
}
