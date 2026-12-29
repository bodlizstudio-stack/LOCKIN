# LOCK IN — 28 DAY PROTOCOL

Zasebna mobilna aplikacija za dnevno beleženje prehrane, teže, treninga in regeneracije. Temelji na osebnem 28-dnevnem načrtu. Vsi podatki ostanejo na napravi.

## Zagon

```bash
npm install
npm run dev
```

Aplikacija je nastavljena na vrata 3000: [http://localhost:3000](http://localhost:3000). Če so vrata 3000 zasedena, zaženi `npx vite --host --port 3010`.

## Namestitev na iPhone

1. Odpri aplikacijo v Safariju.
2. Tapni gumb Deli.
3. Izberi **Dodaj na začetni zaslon**.
4. Potrdi ime **LOCK IN**.

Za namestitev na telefon mora biti aplikacija dosegljiva prek HTTPS ali lokalnega omrežja. Po prvem nalaganju deluje tudi brez povezave.

## Začetek protokola

1. Odpri **Nastavitve**.
2. Preveri profil. Protokol se začne 5. 1. 2027.
3. Prvi teden je 2800 kcal, 190 g beljakovin, 397,5 g OH in 50 g maščob.
4. Kalorije se spremenijo šele, ko na zavihku **Trener** potrdiš nov načrt.

## Varnostna kopija

V **Nastavitve** izberi **Izvozi varnostno kopijo**. Datoteko shrani izven brskalnika. Obnovitev je na istem zaslonu.

Lokalni podatki se lahko izgubijo, če izbrišeš podatke brskalnika ali zamenjaš napravo.

## Poročilo za ChatGPT

Odpri **Trener**, po želji dopiši opombe in tapni **Kopiraj zadnjih 7 dni**. Besedilo prilepi v ChatGPT. Aplikacija podatkov ne pošilja sama.

## Vercel

```bash
npm run build
npx vercel
```

Ali v Vercelu uvozi mapo projekta. Framework: Vite. Build: `npm run build`. Output: `dist`.
