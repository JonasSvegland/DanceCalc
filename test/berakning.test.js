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

console.log('\n' + körda + ' test klara, ' + fel + ' fel.');
process.exit(fel ? 1 : 0);
