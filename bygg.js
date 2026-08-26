/**
 * Bygger tre filer i dist/ av index.html:
 *
 *   demo.html        fristående demo av enbart prisberäkningen
 *   dancecalc.html   fristående sida — ladda upp och länka, eller använd som iframe-källa
 *   inbaddning.html  bara widgeten, att klistra in i ett HTML-block på hemsidan
 *   iframe-kod.html  iframe-snutten med automatisk höjdjustering
 *
 *   node bygg.js
 */
'use strict';
const fs = require('fs');
const path = require('path');

const rot = __dirname;
const dist = path.join(rot, 'dist');
const FONTER = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?' +
  'family=Instrument+Serif:ital@0;1&family=Karla:wght@400;500;700&display=swap">';

/** Bakar in priser.js och berakning.js så att inget behöver laddas separat. */
function baka(källfil) {
  let html = fs.readFileSync(path.join(rot, källfil), 'utf8');
  ['priser.js', 'berakning.js'].forEach(function (fil) {
    const tagg = '<script src="' + fil + '"></script>';
    if (html.indexOf(tagg) === -1) {
      throw new Error('Hittar inte skripttaggen för ' + fil + ' i ' + källfil);
    }
    html = html.replace(tagg, '<script>\n/* ' + fil + ' */\n' +
      fs.readFileSync(path.join(rot, fil), 'utf8') + '</script>');
  });
  return html;
}

const html = baka('index.html');

function mellan(text, start, slut) {
  const i = text.indexOf(start);
  const j = text.indexOf(slut);
  if (i === -1 || j === -1) throw new Error('Hittar inte markörerna ' + start + ' … ' + slut);
  return text.slice(i + start.length, j).trim();
}

fs.mkdirSync(dist, { recursive: true });
const skrivna = [];
function skriv(namn, innehåll) {
  const ut = path.join(dist, namn);
  fs.writeFileSync(ut, innehåll);
  skrivna.push([namn, Math.round(innehåll.length / 1024) + ' kB']);
}

// 1. Fristående sida, och demon av enbart prisberäkningen.
skriv('dancecalc.html', html);
skriv('demo.html', baka('demo.html'));

// 2. Inbäddningsblock: bara widgeten, ljust tema som standard eftersom sidan
//    den klistras in på nästan alltid har vit bakgrund.
const widget = mellan(html, '<!-- widget:start -->', '<!-- widget:slut -->')
  .replace('data-tema="auto" data-lage="fristaende"', 'data-tema="ljus" data-lage="inbaddad"');
skriv('inbaddning.html',
  '<!-- Priskalkylator för terminsavgifter. Klistra in hela blocket i ett\n' +
  '     HTML-block på sidan. All styling är scopad under #dansprisraknare och\n' +
  '     påverkar inget annat på sidan. Byt färger i tokenblocket högst upp i\n' +
  '     <style>, eller sätt --dc-body: inherit för att ärva sajtens typsnitt. -->\n' +
  FONTER + '\n' + widget + '\n');

// 3. iframe-snutt mot den fristående sidan.
skriv('iframe-kod.html',
  '<!-- Alternativ till inbaddning.html: ladda upp dancecalc.html och peka hit.\n' +
  '     Ramen isolerar kalkylatorn helt från sidans egen CSS och växer med\n' +
  '     innehållet i stället för att få en egen rullningslist. -->\n' +
  '<iframe id="dansprisraknare-ram"\n' +
  '        src="/dancecalc.html"\n' +
  '        title="Räkna ut terminsavgiften"\n' +
  '        loading="lazy"\n' +
  '        style="width:100%;height:900px;border:0;display:block"></iframe>\n' +
  '<script>\n' +
  'window.addEventListener("message", function (e) {\n' +
  '  if (!e.data || e.data.dansprisraknare !== "hojd") return;\n' +
  '  var ram = document.getElementById("dansprisraknare-ram");\n' +
  '  if (ram && e.source === ram.contentWindow) ram.style.height = e.data.hojd + "px";\n' +
  '});\n' +
  '</script>\n');

skrivna.forEach(function (rad) { console.log('  dist/' + rad[0].padEnd(18) + rad[1]); });
