import Link from "next/link";

export default function Zabranjeno() {
  return (
    <main className="band"><div className="wrap prijava panel">
      <h2>Nemate pristup ovom ekranu</h2>
      <p>Svaka uloga vidi samo svoj dio aplikacije.</p>
      <Link className="btn" href="/">Natrag na moje zadatke</Link>
    </div></main>
  );
}
