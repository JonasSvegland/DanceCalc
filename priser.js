/**
 * Prisregler för DanceCalc — Höörs danscenter.
 *
 * Avskrivet från prislistan på hoorsdanscenter.se (skärmbild, rubrik
 * "PRISER HÖSTTERMINEN 2026"). Priset sätts inte per namngiven kurs utan per
 * ANTAL GÅNGER I VECKAN inom varje klasstyp, med paketpriser som kan slå
 * trapporna, tillägg för 75-minuterspass, VIP-nivåer och komborabatter.
 *
 * Fältförklaring
 *   grupper .................. prisgrupper som räknas var för sig
 *   grupper.X.trappor ........ priser[n-1] = avgift för n ggr/v
 *   grupper.X.paket .......... fast pris när antalen matchar exakt; det
 *                              billigaste av trappa och paket vinner
 *   grupper.X.tillägg ........ påslag som räknas på en egen räknare
 *   vip ...................... obegränsat dansande; täcker = de räknare som
 *                              ingår. Väljs automatiskt när det blir billigare
 *   komborabatt .............. dras när eleven har pass i minst två grupper
 *   familjerabatt ............ dras en gång per familj
 */
(function (global) {
  'use strict';

  const PRISREGLER = {
    termin: 'Höstterminen 2026',
    källa: 'https://www.hoorsdanscenter.se/priser-varterminen-2026/',
    verifierad: false,

    medlemsavgift: {
      belopp: 100,
      namn: 'Medlemsavgift',
      villkor: 'Tillkommer med 100 kr/år för alla nya elever 2026.'
    },

    grupper: [
      {
        id: 'dans',
        namn: 'Dans',
        trappor: [
          {
            nyckel: 'kidz45',
            namn: '45-minuterspass (kidzklass)',
            priser: [1000, 1600, 1800],
            dropIn: 100
          },
          {
            nyckel: 'dans60',
            namn: '1-timmesklasser',
            not: 'Gäller även flexibility, men inte pole/hoop.',
            priser: [1250, 2300, 3050],
            dropIn: 150
          }
        ],
        paket: [
          {
            namn: 'En 45-minutersklass + en 1-timmesklass',
            antal: { kidz45: 1, dans60: 1 },
            pris: 1900
          }
        ],
        tillägg: [
          {
            nyckel: 'langa75',
            namn: 'Tillägg för 75-minutersklass',
            priser: [250, 300],
            dropIn: 160,
            begränsasAv: 'dans60'
          }
        ]
      },
      {
        id: 'pole',
        namn: 'Pole/hoop',
        trappor: [
          { nyckel: 'poleKidz',  namn: 'Pole/hoop kidz',  priser: [1350, 2400, 3200] },
          { nyckel: 'poleVuxen', namn: 'Pole/hoop vuxen', priser: [1550, 2850, 3800], dropIn: 160 }
        ],
        paket: [
          {
            namn: 'En pole kidz + en pole vuxen',
            antal: { poleKidz: 1, poleVuxen: 1 },
            pris: 2600
          }
        ]
      }
    ],

    vip: [
      { id: 'vip-dans', namn: 'VIP — dans obegränsat (ej pole/hoop)', pris: 3600,
        täcker: ['kidz45', 'dans60'] },
      { id: 'vip-kidz', namn: 'VIP — kidz dans + pole obegränsat', pris: 3800,
        täcker: ['kidz45', 'poleKidz'] },
      { id: 'vip-allt', namn: 'VIP — dans + pole obegränsat', pris: 4550,
        täcker: ['kidz45', 'dans60', 'poleKidz', 'poleVuxen'] }
    ],
    automatiskVip: true,

    komborabatt: {
      namn: 'Komborabatt: kurs dans + kurs pole/hoop',
      belopp: 150,
      gällerVidVip: false
    },
    familjerabatt: {
      namn: 'Familjerabatt',
      belopp: 200,
      minstAntalElever: 2
    },

    betalning: {
      bankgiro: '532-4801',
      swish: '1233717568',
      villkor: 'Ingen faktura skickas ut. Räkna ut rätt summa och betala in, ' +
               'märk betalningen med elevens namn och grupp. Betalas senast ' +
               'innan andra terminsveckan.'
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = PRISREGLER;
  else global.PRISREGLER = PRISREGLER;
})(typeof globalThis !== 'undefined' ? globalThis : this);
