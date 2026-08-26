# DanceCalc

Priskalkylator för terminsavgiften på Höörs danscenter, byggd för att läggas på
hemsidan.

**Syftet** är att göra det enkelt att räkna ut priset när man dansar mer än en dans.
Ju fler klasser i veckan, desto mindre kostar varje klass — men det syns inte av
prislistan, eftersom priset sätts per antal gånger i veckan och dessutom har
paketpriser, tillägg, rabatter och VIP-nivåer som konkurrerar med varandra.
Kalkylatorn räknar ut det och visar rakt ut vad man sparar jämfört med att betala
varje klass för sig.

Priserna är avskrivna från prislistan för höstterminen 2026.

## Kom igång

Öppna `index.html` (kalkylatorn) eller `demo.html` (demon) i en webbläsare. Ingen
server, inget byggsteg, inga beroenden.

```
node test/berakning.test.js   # 54 test mot prislistans rader
node bygg.js                  # bygger dist/
```

## Två sidor, en motor

| Sida | Vad den är till för |
| --- | --- |
| `index.html` | **Kalkylatorn.** Hela familjen, tänkt att läggas på hemsidan. |
| `demo.html` | **Demon.** En person, och visar *hur* priset räknas fram. |

Demon finns för att prismodellen är svårare än den ser ut. Den visar härledningen
steg för steg — vilken trappa som gällde, om ett paketpris slog trapporna, varför
en VIP-nivå valdes bort — med delbelopp och löpande summa för varje steg. Sju
förvalda fall demonstrerar var sin regel i prislistan. Det är sidan att använda när
prisreglerna ska granskas mot skolans egen lista.

## Lägga den på hemsidan

Se **[INBADDNING.md](INBADDNING.md)**. Kortversionen: kör `node bygg.js` och
klistra in `dist/inbaddning.html` i ett HTML-block på prissidan. All CSS är scopad
under `#dansprisraknare`, så widgeten och sajten kan inte störa varandra — testat
mot ett tema som sätter `!important` på `button`, `input` och `p`. Behöver du
starkare isolering finns en iframe-variant med automatisk höjdjustering.

## Filerna

| Fil | Innehåll |
| --- | --- |
| `priser.js` | Hela prislistan som data. **Den enda filen du behöver ändra när priserna ändras.** |
| `berakning.js` | Beräkningsmotorn. Rena funktioner, används av både gränssnittet och testerna. |
| `index.html` | Kalkylatorn. |
| `demo.html` | Demon av enbart prisberäkningen. |
| `test/berakning.test.js` | 54 test: ett per rad i prislistan, plus spåret och invarianterna. |
| `bygg.js` | Bygger `dist/` — fristående sida, inbäddningsblock och iframe-snutt. |
| `INBADDNING.md` | Hur den läggs på hemsidan, och hur färger och typsnitt byts. |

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

Varje beslut motorn tar hamnar i ett **spår** som `prisaElev` returnerar: vilket
steg, vad som hände, delbeloppet, och om steget gav utslag. Demon ritar spåret rakt
av. Ett test låser fast att de tillämpade stegens delbelopp alltid summerar till
slutpriset, så härledningen och priset inte kan glida isär.

Utöver det räknas ett **jämförelsepris**: vad passen skulle kosta om varje klass
betalades för sig till enkelpris. Skillnaden är besparingen som visas under
totalsumman, och det är den som är hela poängen med kalkylatorn. Medlemsavgift och
drop-in räknas inte in i den jämförelsen.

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
