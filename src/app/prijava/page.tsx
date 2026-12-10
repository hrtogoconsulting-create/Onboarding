import { redirect } from "next/navigation";
import { prijavi, trenutni } from "@/lib/auth";

async function prijava(fd: FormData) {
  "use server";
  const r = await prijavi(String(fd.get("email") ?? ""), String(fd.get("lozinka") ?? ""));
  if (r === "ok") redirect("/");
  redirect("/prijava?greska=" + r);
}

const DEMO = [
  ["hrops@demo.hr", "HROPS"],
  ["znr@demo.hr", "ZNR"],
  ["hrbp@demo.hr", "HRBP"],
  ["it@demo.hr", "IT i Nabava"],
  ["marko.kovac@demo.hr", "Voditelj"],
  ["petra.babic@demo.hr", "Mentor"],
  ["ivana.horvat@demo.hr", "Zaposlenik"],
];

export default async function Prijava({ searchParams }: { searchParams: Promise<{ greska?: string }> }) {
  if (await trenutni()) redirect("/");
  const { greska } = await searchParams;
  const demo = process.env.DEMO_MODE === "true";
  return (
    <main className="band">
      <div className="prijava">
        <div className="panel">
          <div className="note">MS Grupacija · vertikala Distribucija</div>
          <h2>Onboarding i offboarding</h2>
          {greska && (
            <div className="poruka greska">
              {greska === "blokirano" ? "Previše neuspjelih pokušaja. Pokušajte za 15 minuta." : "Pogrešan email ili lozinka."}
            </div>
          )}
          <form action={prijava} className="form" style={{ gridTemplateColumns: "1fr" }}>
            <label>Službeni email<input name="email" type="email" autoComplete="username" required /></label>
            <label>Lozinka<input name="lozinka" type="password" autoComplete="current-password" required /></label>
            <div><button>Prijava</button></div>
          </form>
        </div>
        {demo && (
          <div className="panel">
            <h3 style={{ marginTop: 0 }}>Probni korisnici (izmišljeni)</h3>
            <p className="note">Lozinka za sve: <b>Demo2026!</b></p>
            <table><tbody>{DEMO.map(([e, u]) => <tr key={e}><td>{u}</td><td>{e}</td></tr>)}</tbody></table>
          </div>
        )}
      </div>
    </main>
  );
}
