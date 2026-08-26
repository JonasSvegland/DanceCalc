# DanceCalc

Kalkylator för terminsavgiften på Höörs danscenter. Du anger hur många gånger i
veckan varje elev dansar — kalkylatorn räknar ut paketpriser, 75-minuterstillägg,
komborabatt, familjerabatt, medlemsavgift och VIP-nivåer, och visar vilken rad i
prislistan varje krona kommer ifrån.

**Inofficiell.** Priserna är avskrivna från skolans prislista för höstterminen 2026.
Kontrollera alltid summan mot skolans egen sida innan du betalar.

## Kom igång

Öppna `index.html` i en webbläsare. Ingen server, inget byggsteg, inga beroenden.

```
node test/berakning.test.js   # 32 test mot prislistans rader
node bygg.js                  # dist/dancecalc.html – allt i en enda fil
```

## Filerna

| Fil | Innehåll |
| --- | --- |
| `priser.js` | Hela prislistan som data. **Den enda filen du behöver ändra när priserna ändras.** |
| `berakning.js` | Beräkningsmotorn. Rena funktioner, används av både gränssnittet och testerna. |
| `index.html` | Gränssnittet. |
| `test/berakning.test.js` | Test, ett per rad i prislistan. |
| `bygg.js` | Bakar ihop allt till en fristående HTML-fil. |

## Prismodellen

Priset sätts inte per namngiven kurs utan per **antal gånger i veckan** inom varje
klasstyp. Motorn räknar i den här ordningen:

1. **Trappa per klasstyp.** `priser[n-1]` är avgiften för n pass i veckan.
   45-minuterspass, 1-timmesklasser, pole/hoop kidz och pole/hoop vuxen har varsin trappa.
2. **Paketpris.** Matchar elevens antal ett paket exakt vinner det billigaste av
   paketet och trapporna. Exempel: en 45-minutersklass + en 1-timmesklass kostar
   1 900 kr i stället för 1 000 + 1 250 = 2 250 kr.
3. **Tillägg.** 75-minutersklasser lägger på 250 kr för ett pass, 300 kr för två.
4. **Komborabatt.** 150 kr av när eleven har pass i både dans och pole/hoop.
5. **VIP.** Täcker en VIP-nivå allt eleven går på och blir billigare, väljs den
   automatiskt i stället för styckvis pris.
6. **Medlemsavgift.** 100 kr per ny elev 2026.
7. **Familjerabatt.** 200 kr av familjens summa från och med två dansande.

## Så här tolkas de otydliga raderna

Prislistan lämnar några saker öppna. Tolkningarna nedan sitter i `priser.js` och
går att ändra utan att röra beräkningsmotorn:

- **«1 Pole kidz + 1 pole vuxen 2600 kr»** tolkas som två pass för *samma* elev.
  Menar skolan en förälder och ett barn i samma familj behöver regeln flyttas till
  familjenivå.
- **Familjerabatten** dras en gång per familj, inte per elev.
- **Komborabatten** dras på styckvis pris men inte ovanpå ett VIP-pris — VIP
  «dans + pole» innehåller redan kombinationen.
- **Fler än tre pass i veckan** i samma klasstyp saknar pris i listan. Högsta steget
  används och en varning visas i sammanställningen.
- **Terminen.** Adressen som prislistan ligger på heter `priser-varterminen-2026`
  medan rubriken på sidan säger «PRISER HÖSTTERMINEN 2026». Kalkylatorn följer
  rubriken.

## Ändra priserna

Allt ligger i `priser.js`. En trappa ser ut så här:

```js
{ nyckel: 'dans60', namn: '1-timmesklasser', priser: [1250, 2300, 3050], dropIn: 150 }
```

`priser[0]` är 1 gg/v, `priser[1]` är 2 ggr/v och så vidare — lägg till fler steg i
listan om skolan börjar prissätta fyra gånger i veckan. Priserna går också att ändra
direkt i webbläsaren under **Prisregler**; de sparas då lokalt i just den webbläsaren.
