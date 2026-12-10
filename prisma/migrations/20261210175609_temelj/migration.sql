-- CreateEnum
CREATE TYPE "Uloga" AS ENUM ('HROPS', 'ZNR', 'VODITELJ', 'HRBP', 'IT_NABAVA', 'MENTOR', 'ZAPOSLENIK');

-- CreateEnum
CREATE TYPE "ZnrStatus" AS ENUM ('CEKA', 'ZELENO', 'STOP');

-- CreateEnum
CREATE TYPE "Nalaz" AS ENUM ('SPOSOBAN', 'SPOSOBAN_UZ_OGRANICENJE', 'NIJE_SPOSOBAN');

-- CreateEnum
CREATE TYPE "StatusZadatka" AS ENUM ('OTVOREN', 'GOTOV', 'NE_TREBA', 'STOP');

-- CreateEnum
CREATE TYPE "Faza" AS ENUM ('PRIPREMA', 'ZAPOSLEN', 'ONBOARDING', 'ZATVOREN', 'ODUSTAO');

-- CreateTable
CREATE TABLE "Poduzece" (
    "id" TEXT NOT NULL,
    "naziv" TEXT NOT NULL,
    "kratica" TEXT NOT NULL,
    "aktivno" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Poduzece_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pozicija" (
    "id" TEXT NOT NULL,
    "naziv" TEXT NOT NULL,
    "razina" TEXT,
    "posebniRizik" BOOLEAN NOT NULL DEFAULT false,
    "lijecnickiPregled" BOOLEAN NOT NULL DEFAULT false,
    "radnaOprema" TEXT,
    "itPaket" TEXT,
    "sluzbeniAuto" BOOLEAN NOT NULL DEFAULT false,
    "edukacije" TEXT,

    CONSTRAINT "Pozicija_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Rok" (
    "id" TEXT NOT NULL,
    "kljuc" TEXT NOT NULL,
    "opis" TEXT NOT NULL,
    "dana" INTEGER NOT NULL,
    "poduzeceId" TEXT,

    CONSTRAINT "Rok_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Korisnik" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "imePrezime" TEXT NOT NULL,
    "lozinkaHash" TEXT NOT NULL,
    "uloge" "Uloga"[],
    "poduzeceId" TEXT,
    "aktivan" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Korisnik_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sesija" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "korisnikId" TEXT NOT NULL,
    "istjece" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Sesija_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Dolazak" (
    "id" TEXT NOT NULL,
    "kadrovskiKljuc" TEXT NOT NULL,
    "imePrezime" TEXT NOT NULL,
    "poduzeceId" TEXT NOT NULL,
    "pozicija" TEXT NOT NULL,
    "odjel" TEXT NOT NULL,
    "voditeljIme" TEXT NOT NULL,
    "voditeljEmail" TEXT NOT NULL,
    "emailZaposlenika" TEXT NOT NULL,
    "prviDan" DATE NOT NULL,
    "krajProbnog" DATE NOT NULL,
    "posebniRizik" BOOLEAN NOT NULL DEFAULT false,
    "mentorIme" TEXT,
    "mentorEmail" TEXT,
    "buddyIme" TEXT,
    "smjena" TEXT,
    "mjestoJavljanja" TEXT,
    "doceka" TEXT,
    "faza" "Faza" NOT NULL DEFAULT 'PRIPREMA',
    "znrStatus" "ZnrStatus" NOT NULL DEFAULT 'CEKA',
    "uvozId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Dolazak_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ZnrZapis" (
    "id" TEXT NOT NULL,
    "dolazakId" TEXT NOT NULL,
    "oib" TEXT NOT NULL,
    "posebniRizik" BOOLEAN NOT NULL,
    "zaprimljeno" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uputnicaPoslana" TIMESTAMP(3),
    "termin" TIMESTAMP(3),
    "nalaz" "Nalaz",
    "datumNalaza" TIMESTAMP(3),
    "napomena" TEXT,

    CONSTRAINT "ZnrZapis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Zadatak" (
    "id" TEXT NOT NULL,
    "dolazakId" TEXT NOT NULL,
    "uloga" "Uloga" NOT NULL,
    "vrsta" TEXT NOT NULL,
    "opis" TEXT NOT NULL,
    "rok" DATE NOT NULL,
    "status" "StatusZadatka" NOT NULL DEFAULT 'OTVOREN',
    "eskaliran" BOOLEAN NOT NULL DEFAULT false,
    "zavrsioId" TEXT,
    "zavrsioIme" TEXT,
    "zavrseno" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Zadatak_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Uvoz" (
    "id" TEXT NOT NULL,
    "datoteka" TEXT NOT NULL,
    "uvezaoId" TEXT NOT NULL,
    "uvezaoIme" TEXT NOT NULL,
    "redova" INTEGER NOT NULL,
    "uvezeno" INTEGER NOT NULL,
    "greske" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Uvoz_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Email" (
    "id" TEXT NOT NULL,
    "od" TEXT NOT NULL,
    "za" TEXT NOT NULL,
    "predmet" TEXT NOT NULL,
    "tijelo" TEXT NOT NULL,
    "nacin" TEXT NOT NULL DEFAULT 'TEST',
    "dolazakId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Email_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Revizija" (
    "id" TEXT NOT NULL,
    "korisnikId" TEXT,
    "korisnik" TEXT,
    "radnja" TEXT NOT NULL,
    "entitet" TEXT NOT NULL,
    "entitetId" TEXT,
    "detalji" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Revizija_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Poduzece_naziv_key" ON "Poduzece"("naziv");

-- CreateIndex
CREATE UNIQUE INDEX "Poduzece_kratica_key" ON "Poduzece"("kratica");

-- CreateIndex
CREATE UNIQUE INDEX "Pozicija_naziv_key" ON "Pozicija"("naziv");

-- CreateIndex
CREATE UNIQUE INDEX "Rok_kljuc_poduzeceId_key" ON "Rok"("kljuc", "poduzeceId");

-- CreateIndex
CREATE UNIQUE INDEX "Korisnik_email_key" ON "Korisnik"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Sesija_tokenHash_key" ON "Sesija"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "Dolazak_kadrovskiKljuc_poduzeceId_prviDan_key" ON "Dolazak"("kadrovskiKljuc", "poduzeceId", "prviDan");

-- CreateIndex
CREATE UNIQUE INDEX "ZnrZapis_dolazakId_key" ON "ZnrZapis"("dolazakId");

-- CreateIndex
CREATE INDEX "Zadatak_uloga_status_idx" ON "Zadatak"("uloga", "status");

-- CreateIndex
CREATE INDEX "Revizija_entitet_entitetId_idx" ON "Revizija"("entitet", "entitetId");

-- AddForeignKey
ALTER TABLE "Rok" ADD CONSTRAINT "Rok_poduzeceId_fkey" FOREIGN KEY ("poduzeceId") REFERENCES "Poduzece"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Korisnik" ADD CONSTRAINT "Korisnik_poduzeceId_fkey" FOREIGN KEY ("poduzeceId") REFERENCES "Poduzece"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sesija" ADD CONSTRAINT "Sesija_korisnikId_fkey" FOREIGN KEY ("korisnikId") REFERENCES "Korisnik"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dolazak" ADD CONSTRAINT "Dolazak_poduzeceId_fkey" FOREIGN KEY ("poduzeceId") REFERENCES "Poduzece"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dolazak" ADD CONSTRAINT "Dolazak_uvozId_fkey" FOREIGN KEY ("uvozId") REFERENCES "Uvoz"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ZnrZapis" ADD CONSTRAINT "ZnrZapis_dolazakId_fkey" FOREIGN KEY ("dolazakId") REFERENCES "Dolazak"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Zadatak" ADD CONSTRAINT "Zadatak_dolazakId_fkey" FOREIGN KEY ("dolazakId") REFERENCES "Dolazak"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Email" ADD CONSTRAINT "Email_dolazakId_fkey" FOREIGN KEY ("dolazakId") REFERENCES "Dolazak"("id") ON DELETE SET NULL ON UPDATE CASCADE;
