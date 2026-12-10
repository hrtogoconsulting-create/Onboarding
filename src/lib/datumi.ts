// Datumi bez vremena (samo dan) drže se kao Date u ponoć UTC-a.
// "Danas" se računa po zagrebačkom vremenu.

const DAN = 86_400_000;

export function danUtc(g: number, m: number, d: number): Date {
  return new Date(Date.UTC(g, m - 1, d));
}

export function danas(sada: Date = new Date()): Date {
  const dijelovi = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Zagreb",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(sada); // "2026-12-10"
  const [g, m, d] = dijelovi.split("-").map(Number);
  return danUtc(g, m, d);
}

export function dodajDane(d: Date, n: number): Date {
  return new Date(d.getTime() + n * DAN);
}

export function razlikaDana(od: Date, do_: Date): number {
  return Math.round((do_.getTime() - od.getTime()) / DAN);
}

export function dodajMjesece(d: Date, n: number): Date {
  const r = new Date(d.getTime());
  const dan = r.getUTCDate();
  r.setUTCDate(1);
  r.setUTCMonth(r.getUTCMonth() + n);
  const zadnji = new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth() + 1, 0)).getUTCDate();
  r.setUTCDate(Math.min(dan, zadnji));
  return r;
}

// Uskrs (gregorijanski kalendar), za pomične blagdane.
function uskrs(g: number): Date {
  const a = g % 19, b = Math.floor(g / 100), c = g % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const gg = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - gg + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mjesec = Math.floor((h + l - 7 * m + 114) / 31);
  const dan = ((h + l - 7 * m + 114) % 31) + 1;
  return danUtc(g, mjesec, dan);
}

const cache = new Map<number, Set<string>>();

/** Državni praznici i blagdani u Republici Hrvatskoj (Zakon o blagdanima, od 2020.). */
export function praznici(g: number): Set<string> {
  const c = cache.get(g);
  if (c) return c;
  const u = uskrs(g);
  const dani = [
    danUtc(g, 1, 1), danUtc(g, 1, 6),
    u, dodajDane(u, 1), // Uskrs, Uskrsni ponedjeljak
    danUtc(g, 5, 1), danUtc(g, 5, 30),
    dodajDane(u, 60), // Tijelovo
    danUtc(g, 6, 22), danUtc(g, 8, 5), danUtc(g, 8, 15),
    danUtc(g, 11, 1), danUtc(g, 11, 18),
    danUtc(g, 12, 25), danUtc(g, 12, 26),
  ];
  const s = new Set(dani.map(iso));
  cache.set(g, s);
  return s;
}

export function jeRadniDan(d: Date): boolean {
  const dt = d.getUTCDay();
  if (dt === 0 || dt === 6) return false;
  return !praznici(d.getUTCFullYear()).has(iso(d));
}

/** Dodaje n radnih dana (preskače vikende i praznike). */
export function dodajRadneDane(d: Date, n: number): Date {
  let r = d;
  let ostalo = n;
  while (ostalo > 0) {
    r = dodajDane(r, 1);
    if (jeRadniDan(r)) ostalo--;
  }
  return r;
}

/** Broj radnih dana nakon datuma `od` do uključivo `do_`. */
export function radnihDanaIzmedu(od: Date, do_: Date): number {
  let n = 0;
  for (let d = dodajDane(od, 1); d <= do_; d = dodajDane(d, 1)) if (jeRadniDan(d)) n++;
  return n;
}

export function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** "15. 1. 2027." */
export function hrDatum(d: Date | null | undefined): string {
  if (!d) return "—";
  return `${d.getUTCDate()}. ${d.getUTCMonth() + 1}. ${d.getUTCFullYear()}.`;
}

/** Prihvaća 2027-01-15, 15.1.2027., 15. 1. 2027 i 15/01/2027. */
export function parsirajDatum(s: string): Date | null {
  const t = (s || "").trim();
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  let g: number, mj: number, d: number;
  if (m) [g, mj, d] = [+m[1], +m[2], +m[3]];
  else {
    m = t.match(/^(\d{1,2})\s*[./]\s*(\d{1,2})\s*[./]\s*(\d{4})\.?$/);
    if (!m) return null;
    [d, mj, g] = [+m[1], +m[2], +m[3]];
  }
  const r = danUtc(g, mj, d);
  if (r.getUTCFullYear() !== g || r.getUTCMonth() !== mj - 1 || r.getUTCDate() !== d) return null;
  return r;
}
