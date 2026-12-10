/** OIB mora imati točno 11 znamenki. */
export function oibFormatIspravan(oib: string): boolean {
  return /^\d{11}$/.test(oib);
}

/** Kontrolna znamenka OIB-a (ISO 7064, MOD 11,10). */
export function oibKontrolaIspravna(oib: string): boolean {
  if (!oibFormatIspravan(oib)) return false;
  let a = 10;
  for (let i = 0; i < 10; i++) {
    a = (a + Number(oib[i])) % 10;
    if (a === 0) a = 10;
    a = (a * 2) % 11;
  }
  const k = (11 - a) % 10;
  return k === Number(oib[10]);
}

/** Za prikaz izvan ZNR-a: samo zadnje 4 znamenke. */
export function maskirajOib(oib: string): string {
  return "•••••••" + oib.slice(-4);
}
