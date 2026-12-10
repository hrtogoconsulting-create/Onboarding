import type { Svjetlo } from "@/lib/semafor";

const NAZIV = { g: "Zeleno", y: "Žuto", r: "Crveno" } as const;

export function Semafor({ s, tekst }: { s: Svjetlo; tekst?: boolean }) {
  return (
    <span className={`semafor s-${s.boja}`} title={s.razlog}>
      <i aria-label={NAZIV[s.boja]} role="img" />
      {tekst ? s.razlog : <span className="sr" style={{ position: "absolute", left: -9999 }}>{NAZIV[s.boja]}: {s.razlog}</span>}
    </span>
  );
}
