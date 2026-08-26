'use strict';
const assert = require('assert');
const { beräkna, prisaElev } = require('../berakning.js');
const REGLER = require('../priser.js');

let körda = 0, fel = 0;
function test(namn, fn) {
  try { fn(); körda++; console.log('  ok  ' + namn); }
  catch (e) { fel++; console.log('  FEL ' + namn + '\n      ' + e.message); }
}

/** Kortform: elev({ dans60: 2, langa75: 1 }) */
function elev(antal, extra) {
  return Object.assign({ namn: 'Elev', nyElev: false, antal: antal || {} }, extra || {});
}
function pris(antal, extra) { return prisaElev(elev(antal, extra), REGLER).summa; }

console.log('\n45-minuterspass (kidzklass)');
test('1 gg/v kostar 1000 kr', () => assert.strictEqual(pris({ kidz45: 1 }), 1000));
test('2 ggr/v kostar 1600 kr', () => assert.strictEqual(pris({ kidz45: 2 }), 1600));
test('3 ggr/v kostar 1800 kr', () => assert.strictEqual(pris({ kidz45: 3 }), 1800));

console.log('\n1-timmesklasser');
test('1 gg/v kostar 1250 kr', () => assert.strictEqual(pris({ dans60: 1 }), 1250));
test('2 ggr/v kostar 2300 kr', () => assert.strictEqual(pris({ dans60: 2 }), 2300));
test('3 ggr/v kostar 3050 kr', () => assert.strictEqual(pris({ dans60: 3 }), 3050));

console.log('\nPaketpris 45 min + 1 timme');
test('slår trapporna: 1900 kr i stället för 2250 kr', () =>
  assert.strictEqual(pris({ kidz45: 1, dans60: 1 }), 1900));
test('gäller bara vid exakt ett av varje: 2 + 1 blir 1600 + 1250', () =>
  assert.strictEqual(pris({ kidz45: 2, dans60: 1 }), 2850));

console.log('\nTillägg för 75-minutersklass');
test('ett 75-minuterspass lägger på 250 kr', () =>
  assert.strictEqual(pris({ dans60: 1, langa75: 1 }), 1500));
test('två 75-minuterspass lägger på 300 kr totalt, inte 500', () =>
  assert.strictEqual(pris({ dans60: 2, langa75: 2 }), 2600));
test('tillägget läggs även på paketpriset', () =>
  assert.strictEqual(pris({ kidz45: 1, dans60: 1, langa75: 1 }), 2150));

console.log('\nPole och hoop');
test('pole kidz 1 gg/v kostar 1350 kr', () => assert.strictEqual(pris({ poleKidz: 1 }), 1350));
test('pole kidz 3 ggr/v kostar 3200 kr', () => assert.strictEqual(pris({ poleKidz: 3 }), 3200));
test('pole vuxen 2 ggr/v kostar 2850 kr', () => assert.strictEqual(pris({ poleVuxen: 2 }), 2850));
test('en pole kidz + en pole vuxen ger paketpriset 2600 kr', () =>
  assert.strictEqual(pris({ poleKidz: 1, poleVuxen: 1 }), 2600));

console.log('\nKomborabatt');
test('dans + pole ger 150 kr rabatt', () =>
  assert.strictEqual(pris({ dans60: 1, poleVuxen: 1 }), 1250 + 1550 - 150));
test('bara dans ger ingen komborabatt', () =>
  assert.strictEqual(pris({ dans60: 2 }), 2300));

console.log('\nVIP väljs när det blir billigare');
test('1 kidz45 + 3 dans60 blir VIP dans 3600 i stället för 4050', () =>
  assert.strictEqual(pris({ kidz45: 1, dans60: 3 }), 3600));
test('3 kidz45 + 2 pole kidz blir VIP kidz 3800 i stället för 4050', () =>
  assert.strictEqual(pris({ kidz45: 3, poleKidz: 2 }), 3800));
test('3 dans60 + 3 pole vuxen blir VIP allt 4550 i stället för 6700', () =>
  assert.strictEqual(pris({ dans60: 3, poleVuxen: 3 }), 4550));
test('VIP väljs inte när styckvis är billigare', () =>
  assert.strictEqual(pris({ dans60: 2 }), 2300));
test('VIP dans täcker inte pole och kan inte väljas för pole-elever', () => {
  const r = prisaElev(elev({ poleVuxen: 3 }), REGLER);
  assert.strictEqual(r.summa, 3800);
  assert.strictEqual(r.valdVip, null);
});

console.log('\nMedlemsavgift');
test('ny elev betalar 100 kr extra', () =>
  assert.strictEqual(pris({ dans60: 1 }, { nyElev: true }), 1350));
test('elev utan pass betalar ingen medlemsavgift', () =>
  assert.strictEqual(pris({}, { nyElev: true }), 0));

console.log('\nDrop-in');
test('två drop-in på 1-timmesklass kostar 300 kr', () =>
  assert.strictEqual(pris({}, { dropIn: { dans60: 2 } }), 300));
test('drop-in läggs på utanför VIP-priset', () =>
  assert.strictEqual(pris({ kidz45: 1, dans60: 3 }, { dropIn: { kidz45: 1 } }), 3700));

console.log('\nFamiljen');
test('familjerabatt dras när två elever dansar', () => {
  const r = beräkna({ elever: [elev({ dans60: 1 }), elev({ kidz45: 1 })] }, REGLER);
  assert.strictEqual(r.total, 1250 + 1000 - 200);
});
test('ingen familjerabatt för en ensam elev', () => {
  const r = beräkna({ elever: [elev({ dans60: 1 })] }, REGLER);
  assert.strictEqual(r.total, 1250);
});
test('elev utan pass räknas inte som dansande', () => {
  const r = beräkna({ elever: [elev({ dans60: 1 }), elev({})] }, REGLER);
  assert.strictEqual(r.antalDansande, 1);
  assert.strictEqual(r.total, 1250);
});
test('tom familj kostar noll', () =>
  assert.strictEqual(beräkna({ elever: [] }, REGLER).total, 0));

console.log('\nUtanför prislistan');
test('fler pass än trappan täcker ger högsta steget och en varning', () => {
  const r = prisaElev(elev({ dans60: 4 }), REGLER);
  assert.strictEqual(r.summa, 3050);
  assert.strictEqual(r.varningar.length, 1);
  assert.ok(/inget pris/.test(r.varningar[0]));
});
test('inga varningar för priser som står i listan', () =>
  assert.strictEqual(prisaElev(elev({ dans60: 3 }), REGLER).varningar.length, 0));

/* ---- Besparing mot att betala varje klass för sig (syftet med kalkylatorn) ---- */

console.log('\nJämförelse med enkelpris');

test('en enda klass ger ingen besparing', () => {
  const r = prisaElev(elev({ dans60: 1 }), REGLER);
  assert.strictEqual(r.enkelpris, 1250);
  assert.strictEqual(r.besparing, 0);
});
test('två 45-minuterspass sparar 400 kr mot 2 × 1000', () => {
  const r = prisaElev(elev({ kidz45: 2 }), REGLER);
  assert.strictEqual(r.enkelpris, 2000);
  assert.strictEqual(r.besparing, 400);
});
test('paketet 45 min + 1 timme sparar 350 kr mot 2250', () => {
  const r = prisaElev(elev({ kidz45: 1, dans60: 1 }), REGLER);
  assert.strictEqual(r.enkelpris, 2250);
  assert.strictEqual(r.besparing, 350);
});
test('två 75-minuterspass räknas mot 2 × 250 i tillägg', () => {
  const r = prisaElev(elev({ dans60: 2, langa75: 2 }), REGLER);
  assert.strictEqual(r.enkelpris, 2 * 1250 + 2 * 250);
  assert.strictEqual(r.besparing, 3000 - 2600);
});
test('dans + pole sparar komborabatten', () => {
  const r = prisaElev(elev({ dans60: 1, poleVuxen: 1 }), REGLER);
  assert.strictEqual(r.besparing, 150);
});
test('VIP-fallet sparar 1150 kr mot enkelpris', () => {
  const r = prisaElev(elev({ kidz45: 1, dans60: 3 }), REGLER);
  assert.strictEqual(r.enkelpris, 1000 + 3 * 1250);
  assert.strictEqual(r.besparing, 4750 - 3600);
});
test('medlemsavgift och drop-in räknas inte in i besparingen', () => {
  const r = prisaElev(elev({ kidz45: 2 }, { nyElev: true, dropIn: { dans60: 1 } }), REGLER);
  assert.strictEqual(r.besparing, 400);
  assert.strictEqual(r.summa, 1600 + 100 + 150);
});
test('familjerabatten räknas in i familjens besparing', () => {
  const r = beräkna({ elever: [elev({ kidz45: 2 }), elev({ dans60: 1 })] }, REGLER);
  assert.strictEqual(r.besparing, 400 + 200);
  assert.strictEqual(r.antalPass, 3);
});

/* ---- Spåret: motorn ska kunna redovisa sina egna beslut ---- */

console.log('\nSpåret över besluten');

function steg(antal, extra) { return prisaElev(elev(antal, extra), REGLER).spår; }
function texter(antal, extra) { return steg(antal, extra).map(s => s.steg + ': ' + s.text); }

test('trappsteget redovisas med vilket steg som användes', () => {
  const s = steg({ kidz45: 2 })[0];
  assert.strictEqual(s.steg, 'Trappa');
  assert.strictEqual(s.belopp, 1600);
  assert.strictEqual(s.not, 'steg 2 av 3');
});
test('ett vinnande paketpris redovisar vad trapporna hade gett', () => {
  const s = steg({ kidz45: 1, dans60: 1 }).find(x => x.steg === 'Paketpris');
  assert.ok(s.tillämpad, 'paketet ska vara tillämpat');
  assert.ok(/1\s900 kr/.test(s.text) && /2\s250 kr/.test(s.text), s.text);
  assert.strictEqual(s.belopp, -350);
});
test('ett paket som inte matchar redovisas som ej tillämpat', () => {
  const s = steg({ kidz45: 2, dans60: 1 }).find(x => x.steg === 'Paketpris');
  assert.strictEqual(s.tillämpad, false);
  assert.ok(/matchar inget paketpris/.test(s.text), s.text);
});
test('VIP som inte täcker allt redovisar vad den saknar', () => {
  const s = steg({ dans60: 1, poleVuxen: 1 }).filter(x => x.steg === 'VIP');
  const kidz = s.find(x => /kidz/i.test(x.text));
  assert.ok(kidz && /täcker inte/.test(kidz.text), 'VIP kidz ska falla på täckningen');
  assert.ok(s.every(x => !x.tillämpad), 'ingen VIP ska väljas här');
});
test('vald VIP redovisar vad den slog', () => {
  const s = steg({ kidz45: 1, dans60: 3 }).find(x => x.steg === 'VIP' && x.tillämpad);
  assert.ok(/3\s600 kr/.test(s.text) && /4\s050 kr/.test(s.text), s.text);
  assert.strictEqual(s.belopp, -450);
});
test('komborabatten redovisas både när den slår till och när den inte gör det', () => {
  const med = steg({ dans60: 1, poleVuxen: 1 }).find(x => x.steg === 'Komborabatt');
  const utan = steg({ dans60: 1 }).find(x => x.steg === 'Komborabatt');
  assert.strictEqual(med.belopp, -150);
  assert.strictEqual(utan.tillämpad, false);
});
test('drop-in redovisas som opåverkad av rabatter', () => {
  const s = steg({}, { dropIn: { dans60: 2 } }).find(x => x.steg === 'Drop-in');
  assert.strictEqual(s.belopp, 300);
  assert.ok(/påverkas inte/.test(s.not), s.not);
});
test('stegen kommer i beräkningsordning', () => {
  const ordning = texter({ kidz45: 1, dans60: 1, poleVuxen: 1 }, { nyElev: true })
    .map(t => t.split(':')[0]);
  assert.strictEqual(ordning[0], 'Trappa');
  assert.ok(ordning.indexOf('Komborabatt') > ordning.indexOf('Paketpris'));
  assert.ok(ordning.indexOf('Medlemsavgift') > ordning.indexOf('Komborabatt'));
});
test('inga pass ger inga steg alls', () => {
  assert.strictEqual(steg({}).length, 0);
});

console.log('\nAlternativen som jämförs');
test('alternativen listar enkelpris, regelpris och täckande VIP', () => {
  const a = prisaElev(elev({ kidz45: 1, dans60: 3 }), REGLER).alternativ;
  assert.strictEqual(a[0].namn, 'Varje klass för sig, till enkelpris');
  assert.strictEqual(a[0].pris, 4750);
  assert.strictEqual(a[1].pris, 4050);
  assert.ok(a.some(x => /VIP/.test(x.namn) && x.pris === 3600 && x.valt), 'VIP dans ska vara markerad som vald');
});
test('VIP som inte täcker passen kommer inte med bland alternativen', () => {
  // VIP kidz täcker kidz-dans och pole kidz, alltså inte 1-timmesklasser.
  const a = prisaElev(elev({ dans60: 1 }), REGLER).alternativ;
  assert.ok(a.every(x => x.nyckel !== 'vip-kidz'), 'VIP kidz ska inte listas');
  assert.ok(a.some(x => x.nyckel === 'vip-dans'), 'VIP dans täcker och ska listas');
});
test('en enda klass markerar regelpriset som valt, inte enkelpriset', () => {
  // Båda landar på 1000 kr — bara den väg motorn tog ska vara markerad.
  const a = prisaElev(elev({ kidz45: 1 }), REGLER).alternativ;
  assert.strictEqual(a[0].pris, a[1].pris);
  assert.strictEqual(a[0].valt, false);
  assert.strictEqual(a[1].valt, true);
});
test('exakt ett alternativ är markerat som valt', () => {
  [{ kidz45: 1 }, { kidz45: 1, dans60: 1 }, { dans60: 3, poleVuxen: 3 }].forEach(a => {
    const valda = prisaElev(elev(a), REGLER).alternativ.filter(x => x.valt);
    assert.strictEqual(valda.length, 1, JSON.stringify(a) + ' gav ' + valda.length + ' valda');
  });
});

test('de tillämpade stegens delbelopp summerar till slutpriset', () => {
  const fall = [
    { kidz45: 1 }, { kidz45: 2 }, { kidz45: 3 },
    { dans60: 1 }, { dans60: 2, langa75: 1 }, { dans60: 2, langa75: 2 },
    { kidz45: 1, dans60: 1 }, { kidz45: 1, dans60: 1, langa75: 1 },
    { kidz45: 2, dans60: 1 }, { kidz45: 1, dans60: 3 },
    { poleKidz: 1 }, { poleKidz: 1, poleVuxen: 1 }, { poleVuxen: 3 },
    { dans60: 1, poleVuxen: 1 }, { kidz45: 3, poleKidz: 2 },
    { dans60: 3, poleVuxen: 3 }, { dans60: 4 }
  ];
  fall.forEach(a => {
    [false, true].forEach(ny => {
      const r = prisaElev(elev(a, { nyElev: ny, dropIn: { dans60: 1 } }), REGLER);
      const summerat = r.spår
        .filter(x => x.tillämpad)
        .reduce((s, x) => s + (x.belopp || 0), 0);
      assert.strictEqual(summerat, r.summa,
        JSON.stringify(a) + (ny ? ' (ny elev)' : '') + ': spåret gav ' + summerat +
        ' men priset blev ' + r.summa);
    });
  });
});

console.log('\n' + körda + ' test klara, ' + fel + ' fel.');
process.exit(fel ? 1 : 0);
