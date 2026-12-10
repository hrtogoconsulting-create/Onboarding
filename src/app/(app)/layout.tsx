import Link from "next/link";
import { zahtijevaj } from "@/lib/auth";
import { ekraniZa, NAZIV_EKRANA, NAZIV_ULOGE } from "@/lib/prava";
import { odjava } from "./akcije";
import { NavLink } from "@/components/NavLink";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const k = await zahtijevaj();
  const testni = process.env.EMAIL_MODE !== "live";
  return (
    <>
      <header className="top">
        <div className="band wrap">
          <div>
            <div style={{ opacity: 0.7, fontSize: 14 }}>MS Grupacija · vertikala Distribucija</div>
            <h1><Link href="/" style={{ textDecoration: "none" }}>Onboarding i offboarding</Link></h1>
          </div>
          <div className="korisnik">
            {testni && <span className="test">Testni način · emailovi se ne šalju</span>}
            <span>{k.imePrezime} · {k.uloge.map((u) => NAZIV_ULOGE[u]).join(", ")}</span>
            <form action={odjava}><button>Odjava</button></form>
          </div>
        </div>
        <nav className="glavni">
          {ekraniZa(k.uloge).map((e) => (
            <NavLink key={e} href={`/${e}`}>{NAZIV_EKRANA[e]}</NavLink>
          ))}
        </nav>
      </header>
      <main className="band"><div className="wrap">{children}</div></main>
    </>
  );
}
