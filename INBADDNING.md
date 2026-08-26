# Lägga kalkylatorn på hemsidan

Kör `node bygg.js` först — det skapar filerna i `dist/`.

Det finns två vägar. **Alternativ 1 är enklast** och kräver ingen filuppladdning.

---

## Alternativ 1 — klistra in ett HTML-block

1. Kör `node bygg.js`.
2. Öppna `dist/inbaddning.html` och kopiera **hela** innehållet.
3. Redigera prissidan på hemsidan, lägg till ett block av typen **Anpassad HTML**
   (WordPress heter det *Custom HTML*, i Elementor är det widgeten *HTML*).
4. Klistra in och publicera.

All CSS ligger scopad under `#dansprisraknare`. Widgeten kan alltså inte påverka
resten av sidan, och sajtens egna regler för `button`, `input` och `p` kan inte
påverka widgeten — det är testat mot ett tema som sätter `!important` på allihop.

> Vissa hemsideverktyg tvättar bort `<script>` ur HTML-block. Om kalkylatorn
> visas men inte reagerar när du trycker på plusknapparna är det det som hänt —
> använd alternativ 2 i stället.

## Alternativ 2 — iframe

Isolerar kalkylatorn helt från sidans CSS. Kräver att en fil laddas upp.

1. Kör `node bygg.js` och ladda upp `dist/dancecalc.html` till webbservern,
   till exempel som `https://www.hoorsdanscenter.se/dancecalc.html`.
2. Klistra in innehållet i `dist/iframe-kod.html` i ett HTML-block på prissidan.
3. Rätta `src` i snutten så att den pekar på filen du laddade upp.

Ramen justerar sin höjd själv: kalkylatorn mäter sig och skickar höjden till
sidan omkring, så det blir aldrig en rullningslist inuti ramen. Kalkylatorn
märker också själv att den ligger i en ram och går då till kompakt läge — utan
den stora rubriken, som sidan runt omkring redan har.

---

## Anpassa utseendet

Högst upp i `<style>` i inbäddningsblocket ligger alla färger och typsnitt som
CSS-variabler. Byt bara värdena där:

| Variabel | Styr |
| --- | --- |
| `--dc-accent` | Knappar, totalsumman, markerade siffror |
| `--dc-brass` | Rabatter och besparingsrutan |
| `--dc-ink` / `--dc-muted` | Text och sekundär text |
| `--dc-ground` | Widgetens bakgrund (`#ffffff` i inbäddat läge) |
| `--dc-surface` / `--dc-line` | Kortens bakgrund och ramar |
| `--dc-display` / `--dc-body` | Rubrik- och brödtextstypsnitt |

Vill du att kalkylatorn ärver sajtens eget typsnitt i stället för de inbakade:

```css
--dc-body: inherit;
--dc-display: inherit;
```

Då kan du också ta bort `<link ... fonts.googleapis.com ...>` överst i blocket.

**Mörkt tema.** Blocket står på `data-tema="ljus"`. Sätt `data-tema="morkt"` för
mörkt, eller `data-tema="auto"` för att följa besökarens systeminställning —
det sista bara om sidan runt omkring också har ett mörkt läge.

## Vad besökaren får sparat

Ifyllda pass och egna prisregler sparas i besökarens egen webbläsare
(`localStorage`) så att sidan minns vad de fyllt i om de kommer tillbaka.
Ingenting skickas någon annanstans — kalkylatorn gör inga nätverksanrop alls
utöver typsnitten.

## När priserna ändras

Ändra `priser.js`, kör `node bygg.js` och klistra in blocket på nytt (alternativ 1)
eller ladda upp `dist/dancecalc.html` igen (alternativ 2). Besökare som redan
sparat egna regler i sin webbläsare trycker **Återställ standard** under
*Prisregler* för att få de nya priserna.
