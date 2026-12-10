import { zahtijevaj } from "@/lib/auth";
import { db } from "@/lib/db";
import { CSV_ZAGLAVLJE } from "@/lib/csv";
import { danas, dodajDane, hrDatum } from "@/lib/datumi";
import { UvozCsv } from "./UvozCsv";

function primjer() {
  const d = danas();
  const f = (n: number) => hrDatum(dodajDane(d, n));
  // Izmišljene osobe; OIB-i su izmišljeni (s ispravnom kontrolnom znamenkom ili namjerno neispravni).
  return [
    CSV_ZAGLAVLJE,
    `MSL-0901;Marina Kos;69435151530;M SAN Logistika;Skladišni radnik;Skladište Zagreb;Marko Kovač;marko.kovac@demo.hr;marina.kos@demo.hr;${f(12)};da`,
    `MSE-0051;Ante Vuković;12345678903;M SAN Eko;Referent nabave;Nabava;Sanja Pavlović;sanja.pavlovic@demo.hr;ante.vukovic@demo.hr;${f(20)};ne`,
    `MSG-0999;Iva Perić;1000000;M SAN Grupa;Product manager;;Igor Šarić;igor.saric@demo.hr;;${f(15)};ne`,
  ].join("\n");
}

export default async function Uvoz() {
  await zahtijevaj("uvoz");
  const uvozi = await db.uvoz.findMany({ orderBy: { createdAt: "desc" }, take: 10 });
  return (
    <>
      <UvozCsv zaglavlje={CSV_ZAGLAVLJE} primjer={primjer()} />
      <div className="panel">
        <h2>Zadnji uvozi</h2>
        <div className="scroll">
          <table className="stack">
            <thead><tr><th>Kada</th><th>Datoteka</th><th>Uvezao</th><th>Redova</th><th>Uvezeno</th><th>Greške</th></tr></thead>
            <tbody>
              {uvozi.map((u) => {
                const g = u.greske as { broj: number; ime?: string; greske: string[] }[];
                return (
                  <tr key={u.id}>
                    <td className="nw">{u.createdAt.toLocaleString("hr-HR", { timeZone: "Europe/Zagreb" })}</td>
                    <td>{u.datoteka}</td>
                    <td>{u.uvezaoIme}</td>
                    <td>{u.redova}</td>
                    <td>{u.uvezeno}</td>
                    <td>{g.length ? g.map((x) => <div key={x.broj}><small className="t-bad">Red {x.broj}{x.ime ? ` (${x.ime})` : ""}: {x.greske.join(", ")}</small></div>) : <span className="t-ok">nema</span>}</td>
                  </tr>
                );
              })}
              {!uvozi.length && <tr><td colSpan={6} className="note">Još nema uvoza.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      <div className="panel">
        <h2>Pravila uvoza</h2>
        <ul style={{ margin: 0, paddingLeft: 20 }}>
          <li>Stupci su odvojeni točkom sa zarezom (prihvaća se i zarez). Prvi red je zaglavlje.</li>
          <li>OIB mora imati 11 znamenki. Ako kontrolna znamenka ne odgovara, red se uvozi uz upozorenje.</li>
          <li>Poduzeće mora biti s popisa (naziv ili kratica). Prvi dan mora biti valjan datum (15. 1. 2027. ili 2027-01-15).</li>
          <li>Posebni rizik: „da” ili „ne”. Ako je prazno, uzima se iz tablice pozicija.</li>
          <li>Isti zaposlenik s istim prvim danom ne može se uvesti dvaput.</li>
        </ul>
      </div>
    </>
  );
}
