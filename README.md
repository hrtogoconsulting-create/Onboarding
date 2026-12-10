# Onboarding i offboarding · MS Grupacija

Web aplikacija za praćenje dolazaka i odlazaka zaposlenika u vertikali Distribucija
(M SAN Grupa, MR servis, M SAN Logistika, M SAN Eko). Radi u pregledniku na računalu i mobitelu, bez Microsofta 365.

Izvor zahtjeva: *Onboarding i offboarding – funkcionalno-tehnička specifikacija* i klikabilni prototip.

## Što je napravljeno (faza 1: temelj)

| Dio | Opis |
|---|---|
| Prijava | Službeni email i lozinka. Sesija traje 12 sati. Nakon 8 neuspjelih pokušaja prijava se blokira na 15 minuta. |
| Uloge | HROPS, ZNR, voditelj, HRBP, IT i Nabava, mentor, zaposlenik. Svaka uloga vidi samo svoje ekrane i svoje ljude (`src/lib/prava.ts`). |
| Model podataka | Poduzeća, pozicije, rokovi, korisnici, dolasci, ZNR zapis, zadaci, uvozi, emailovi, povijest promjena (`prisma/schema.prisma`). |
| Uvoz CSV-a iz HR+ | Pregled prije uvoza, provjera svakog reda (OIB 11 znamenki, poduzeće s popisa, valjan datum, emailovi, duplikati). Redovi s greškom se ne uvoze. |
| ZNR slot | Vidi ga samo ZNR. OIB i nalaz žive u zasebnoj tablici; ostali vide samo „sposoban da/ne”. ZNR označava poslanu uputnicu i upisuje nalaz. |
| Semafor | Zeleno, žuto, crveno po pravilima iz specifikacije. Semafor zaposlenika je najgori semafor njegovih otvorenih koraka. |
| Tokovi | T1 (uvoz), T3 (nalaz ZNR-a), T4 (potvrda zapošljavanja otvara zadatke voditelju, IT-u i Nabavi). |
| Emailovi | **Testni način**: ništa se ne šalje, poruke se spremaju i vide na ekranu „Test emailovi”. |
| Povijest promjena | Svaka promjena bilježi tko je i kada promijenio. |

Sljedeće faze (2 do 6) su u specifikaciji, poglavlje 8.

## Pokretanje na računalu (za razvojnog programera)

Potrebno: Node.js 22 i PostgreSQL 16 (ili Docker).

```bash
docker compose up -d          # baza (ili vlastiti PostgreSQL)
cp .env.example .env
npm install
npx prisma migrate deploy     # kreira tablice
npm run db:seed               # izmišljeni probni podaci i korisnici
DEMO_MODE=true npm run dev    # http://localhost:3000
```

Probni korisnici (svi s lozinkom `Demo2026!`): `hrops@demo.hr`, `znr@demo.hr`, `hrbp@demo.hr`, `it@demo.hr`,
`marko.kovac@demo.hr` (voditelj), `petra.babic@demo.hr` (mentor), `ivana.horvat@demo.hr` (zaposlenik).
`DEMO_MODE=true` prikazuje ih na stranici za prijavu; na pravom poslužitelju to se ne uključuje.

Testovi: `npm test`. Provjera tipova: `npm run lint`.

## Struktura

```
prisma/schema.prisma     model podataka
prisma/seed.ts           probni podaci
src/lib/                 pravila: prava, semafor, csv, datumi (radni dani i blagdani RH), tokovi, uvoz
src/app/(app)/           ekrani: zadaci, dolasci, uvoz, znr, emailovi, postavke
tests/                   automatski testovi pravila
```

## Otvoreno (treba od IT-a i HR-a)

- Hosting u EU, domena, baza s dnevnom sigurnosnom kopijom
- Servis za slanje emailova (do tada aplikacija ostaje u testnom načinu)
- Dvofaktorska prijava za HROPS, ZNR i HRBP (planirano prije pilota)
- Obrazac uputnice (PDF) i email medicine rada
- Primjer CSV izvoza iz HR+ s izmišljenim podacima, da potvrdimo nazive stupaca

## Isprobavanje bez instalacije (GitHub Codespaces)

1. Na stranici repozitorija kliknite zeleni gumb **Code** → kartica **Codespaces** → **Create codespace** (na grani s ovim kodom).
2. Pričekajte nekoliko minuta dok se sve pripremi. Aplikacija se otvara sama u novoj kartici preglednika
   (ako se ne otvori: kartica **Ports** dolje → redak „Aplikacija” → ikona globusa).
3. Prijavite se jednim od probnih korisnika s lozinkom `Demo2026!`. Svi podaci su izmišljeni, a emailovi se ne šalju.
4. Kad završite, codespace ugasite (Code → Codespaces → … → Delete) da ne troši besplatne sate.
