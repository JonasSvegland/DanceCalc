/**
 * Bygger en fristående dist/dancecalc.html med priser.js och berakning.js
 * inbakade, för att kunna publiceras eller mejlas som en enda fil.
 *
 *   node bygg.js
 */
'use strict';
const fs = require('fs');
const path = require('path');

const rot = __dirname;
let html = fs.readFileSync(path.join(rot, 'index.html'), 'utf8');

['priser.js', 'berakning.js'].forEach(function (fil) {
  const kod = fs.readFileSync(path.join(rot, fil), 'utf8');
  const tagg = '<script src="' + fil + '"></script>';
  if (html.indexOf(tagg) === -1) throw new Error('Hittar inte skripttaggen för ' + fil);
  html = html.replace(tagg, '<script>\n/* ' + fil + ' */\n' + kod + '</script>');
});

fs.mkdirSync(path.join(rot, 'dist'), { recursive: true });
const ut = path.join(rot, 'dist', 'dancecalc.html');
fs.writeFileSync(ut, html);
console.log('Skrev ' + ut + ' (' + Math.round(html.length / 1024) + ' kB)');
