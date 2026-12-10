import { zahtijevaj } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function Emailovi() {
  await zahtijevaj("emailovi");
  const e = await db.email.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <div className="panel">
      <h2>Test emailovi</h2>
      <p className="note" style={{ marginTop: -6 }}>
        Aplikacija je u testnom načinu: nijedan email ne odlazi stvarnim ljudima. Ovdje vidite što bi bilo poslano.
        Stvarno slanje uključuje se tek kad IT odabere servis za email.
      </p>
      {e.map((m) => (
        <details key={m.id} style={{ borderBottom: "1px solid var(--line)", padding: "8px 0" }}>
          <summary>
            <b>{m.predmet}</b><br />
            <small className="t-mute">Za: {m.za} · Od: {m.od} · {m.createdAt.toLocaleString("hr-HR", { timeZone: "Europe/Zagreb" })} · <span className="t-bad">{m.nacin}</span></small>
          </summary>
          <pre style={{ whiteSpace: "pre-wrap", font: "inherit", background: "var(--soft)", padding: 12 }}>{m.tijelo}</pre>
        </details>
      ))}
      {!e.length && <p className="note">Još nema emailova.</p>}
    </div>
  );
}
