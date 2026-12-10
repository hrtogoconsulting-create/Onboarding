import { notFound } from "next/navigation";
import Link from "next/link";
import { zahtijevaj } from "@/lib/auth";
import { db } from "@/lib/db";
import { dolazakZa } from "@/lib/dolasci";
import { NAZIV_ULOGE, vidiSveDolaske, ZNR_STATUS_TEKST } from "@/lib/prava";
import { danas as danasFn, hrDatum } from "@/lib/datumi";
import { svjetloDolaska, svjetloZadatka } from "@/lib/semafor";
import { Semafor } from "@/components/Semafor";
import { potvrdiZaposlenje } from "../../zadaci/akcije";

export default async function Dolazak({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; greska?: string }>;
}) {
  const k = await zahtijevaj("dolasci");
  const { id } = await params;
  const { ok, greska } = await searchParams;
  const d = await dolazakZa(k, id);
  if (!d) notFound();
  const danas = danasFn();
  const l = svjetloDolaska(d, d.zadaci, danas);
  const hr = vidiSveDolaske(k.uloge);
  const samoZaposlenik = !hr && !k.uloge.includes("VODITELJ") && !k.uloge.includes("MENTOR");
  const [revizija, emailovi] = hr
    ? await Promise.all([
        db.revizija.findMany({ where: { entitetId: { in: [d.id, ...d.zadaci.map((z) => z.id)] } }, orderBy: { createdAt: "desc" }, take: 30 }),
        db.email.findMany({ where: { dolazakId: d.id }, orderBy: { createdAt: "desc" } }),
      ])
    : [[], []];
  const moze = k.uloge.includes("HROPS") && d.faza === "PRIPREMA" && d.znrStatus === "ZELENO";

  return (
    <>
      {ok && <div className="poruka">{ok}</div>}
      {greska && <div className="poruka greska">{greska}</div>}
      <p><Link href="/dolasci">← Svi dolasci</Link></p>
      <div className="grid2">
        <div className="panel">
          <h2>{d.imePrezime}</h2>
          <p style={{ marginTop: -6 }}><Semafor s={l} tekst /></p>
          <dl className="podaci">
            <dt>Kadrovski ključ</dt><dd>{d.kadrovskiKljuc}</dd>
            <dt>Poduzeće</dt><dd>{d.poduzece.naziv}</dd>
            <dt>Pozicija</dt><dd>{d.pozicija}</dd>
            <dt>Odjel</dt><dd>{d.odjel}</dd>
            <dt>Voditelj</dt><dd>{d.voditeljIme}</dd>
            <dt>Prvi dan</dt><dd>{hrDatum(d.prviDan)}</dd>
            <dt>Kraj probnog rada</dt><dd>{hrDatum(d.krajProbnog)}</dd>
            <dt>Mentor</dt><dd>{d.mentorIme ?? "— (upisuje voditelj)"}</dd>
            <dt>Buddy</dt><dd>{d.buddyIme ?? "— (upisuje voditelj)"}</dd>
            <dt>Smjena</dt><dd>{d.smjena ?? "—"}</dd>
            <dt>Mjesto javljanja</dt><dd>{d.mjestoJavljanja ?? "—"}</dd>
            {!samoZaposlenik && <><dt>ZNR</dt><dd>{ZNR_STATUS_TEKST[d.znrStatus]}</dd></>}
          </dl>
          <p className="note">OIB i nalaz medicine rada nisu ovdje: vidi ih samo ZNR.</p>
          {moze && (
            <form action={potvrdiZaposlenje}>
              <input type="hidden" name="dolazakId" value={d.id} />
              <input type="hidden" name="povratak" value={`/dolasci/${d.id}`} />
              <button>Potvrdi: zaposlen u HR+</button>
            </form>
          )}
        </div>
        {!samoZaposlenik && (
          <div className="panel" style={{ alignSelf: "start" }}>
            <h2>Koraci</h2>
            <ul className="tl">
              {d.zadaci.map((z) => (
                <li key={z.id}>
                  <span>{z.opis}<small>{NAZIV_ULOGE[z.uloga]} · rok {hrDatum(z.rok)}{z.zavrsioIme ? ` · završio ${z.zavrsioIme}` : ""}</small></span>
                  <Semafor s={svjetloZadatka(z, danas)} />
                </li>
              ))}
              {!d.zadaci.length && <li className="note">Još nema koraka.</li>}
            </ul>
          </div>
        )}
      </div>
      {hr && (
        <div className="grid2">
          <div className="panel">
            <h2>Emailovi (testni način)</h2>
            {emailovi.map((e) => (
              <details key={e.id} style={{ borderBottom: "1px solid var(--line)", padding: "6px 0" }}>
                <summary><b>{e.predmet}</b> <small className="t-mute">za {e.za}</small></summary>
                <pre style={{ whiteSpace: "pre-wrap", font: "inherit" }}>{e.tijelo}</pre>
              </details>
            ))}
            {!emailovi.length && <p className="note">Nema emailova.</p>}
          </div>
          <div className="panel">
            <h2>Povijest promjena</h2>
            <ul className="tl">
              {revizija.map((r) => (
                <li key={r.id}><span>{r.radnja}<small>{r.korisnik}</small></span><small className="nw t-mute">{r.createdAt.toLocaleString("hr-HR", { timeZone: "Europe/Zagreb" })}</small></li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
