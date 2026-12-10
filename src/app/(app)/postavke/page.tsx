import { zahtijevaj } from "@/lib/auth";
import { db } from "@/lib/db";
import { NAZIV_ULOGE } from "@/lib/prava";
import { ZADANI_ROKOVI, type KljucRoka } from "@/lib/rokovi";
import { dodajKorisnika, promijeniAktivnost, spremiPoziciju, spremiRok } from "./akcije";

export default async function Postavke({ searchParams }: { searchParams: Promise<{ ok?: string; greska?: string }> }) {
  await zahtijevaj("postavke");
  const { ok, greska } = await searchParams;
  const [poduzeca, pozicije, rokovi, korisnici] = await Promise.all([
    db.poduzece.findMany({ orderBy: { naziv: "asc" } }),
    db.pozicija.findMany({ orderBy: { naziv: "asc" } }),
    db.rok.findMany({ include: { poduzece: true } }),
    db.korisnik.findMany({ orderBy: { imePrezime: "asc" } }),
  ]);
  const kljucevi = Object.keys(ZADANI_ROKOVI) as KljucRoka[];
  const vrijednost = (kljuc: string, pid: string | null) =>
    rokovi.find((r) => r.kljuc === kljuc && r.poduzeceId === pid)?.dana;

  return (
    <>
      {ok && <div className="poruka">{ok}</div>}
      {greska && <div className="poruka greska">{greska}</div>}
      <div className="panel">
        <h2>Rokovi</h2>
        <p className="note" style={{ marginTop: -6 }}>Zadani rok vrijedi za sva poduzeća. Poduzeće može imati svoj rok, koji tada ima prednost.</p>
        <div className="scroll">
          <table className="stack">
            <thead><tr><th>Rok</th><th>Sva poduzeća</th>{poduzeca.map((p) => <th key={p.id}>{p.naziv}</th>)}</tr></thead>
            <tbody>
              {kljucevi.map((kl) => (
                <tr key={kl}>
                  <td>{ZADANI_ROKOVI[kl].opis}</td>
                  {[null, ...poduzeca.map((p) => p.id)].map((pid) => (
                    <td key={pid ?? "sve"}>
                      <form action={spremiRok} className="akcije">
                        <input type="hidden" name="kljuc" value={kl} />
                        <input type="hidden" name="poduzeceId" value={pid ?? ""} />
                        <input name="dana" type="number" min={0} max={365} style={{ width: 70 }} aria-label="Dana"
                          defaultValue={vrijednost(kl, pid) ?? (pid ? "" : ZADANI_ROKOVI[kl].dana)} placeholder="zadano" />
                        <button className="ghost sm">Spremi</button>
                      </form>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="grid2">
        <div className="panel">
          <h2>Pozicije</h2>
          <p className="note" style={{ marginTop: -6 }}>Posebni rizik znači da je prije dolaska potreban liječnički pregled. Koristi se kad CSV nema stupac „posebni_rizik” popunjen.</p>
          <table className="stack">
            <thead><tr><th>Pozicija</th><th>Posebni rizik</th></tr></thead>
            <tbody>{pozicije.map((p) => <tr key={p.id}><td>{p.naziv}</td><td>{p.posebniRizik ? <span className="tag t-bad">da</span> : "ne"}</td></tr>)}</tbody>
          </table>
          <h3>Dodaj ili promijeni poziciju</h3>
          <form action={spremiPoziciju} className="form">
            <label>Naziv<input name="naziv" required /></label>
            <label style={{ flexDirection: "row", alignItems: "center", gap: 8, color: "var(--ink)" }}><input type="checkbox" name="posebniRizik" style={{ minHeight: "auto" }} /> Posebni rizik</label>
            <div><button>Spremi poziciju</button></div>
          </form>
        </div>
        <div className="panel" style={{ alignSelf: "start" }}>
          <h2>Poduzeća</h2>
          <ul>{poduzeca.map((p) => <li key={p.id}>{p.naziv} <span className="t-mute">({p.kratica})</span></li>)}</ul>
        </div>
      </div>
      <div className="panel">
        <h2>Korisnici</h2>
        <div className="scroll">
          <table className="stack">
            <thead><tr><th>Ime</th><th>Email</th><th>Uloge</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {korisnici.map((u) => (
                <tr key={u.id}>
                  <td>{u.imePrezime}</td><td>{u.email}</td>
                  <td>{u.uloge.map((x) => NAZIV_ULOGE[x]).join(", ")}</td>
                  <td>{u.aktivan ? <span className="t-ok">aktivan</span> : <span className="t-mute">neaktivan</span>}</td>
                  <td><form action={promijeniAktivnost}><input type="hidden" name="id" value={u.id} /><button className="ghost sm">{u.aktivan ? "Deaktiviraj" : "Aktiviraj"}</button></form></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3>Novi korisnik</h3>
        <form action={dodajKorisnika} className="form">
          <label>Ime i prezime<input name="imePrezime" required /></label>
          <label>Službeni email<input name="email" type="email" required /></label>
          <label>Početna lozinka (barem 10 znakova)<input name="lozinka" type="password" minLength={10} required autoComplete="new-password" /></label>
          <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="note">Uloge</legend>
            {Object.entries(NAZIV_ULOGE).map(([u, n]) => (
              <label key={u} style={{ display: "inline-flex", gap: 6, marginRight: 12 }}><input type="checkbox" name="uloge" value={u} style={{ minHeight: "auto" }} />{n}</label>
            ))}
          </fieldset>
          <div><button>Dodaj korisnika</button></div>
        </form>
      </div>
    </>
  );
}
