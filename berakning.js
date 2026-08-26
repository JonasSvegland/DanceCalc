/**
 * Beräkningsmotor för DanceCalc.
 *
 * Rena funktioner utan sidoeffekter. Samma fil används av kalkylatorn
 * (via <script src>), av demon och av testerna (via require i Node).
 *
 * Indata per elev:
 *   { namn, nyElev, antal: { <trappnyckel>: antal pass/vecka }, dropIn: { ... } }
 *
 * Utdata per elev: färdiga kvittorader som gränssnittet bara ritar ut, plus ett
 * spår över besluten motorn tog på vägen — vilken trappa, om ett paketpris slog
 * trapporna, om VIP tog över — så att uträkningen går att granska rad för rad.
 */
(function (global) {
  'use strict';

  function gånger(n) { return n === 1 ? '1 gg/v' : n + ' ggr/v'; }

  function kronor(belopp) {
    return new Intl.NumberFormat('sv-SE').format(Math.round(belopp)) + ' kr';
  }

  /** priser[n-1] = avgiften för n pass. Fler pass än listan täcker: högsta steget. */
  function trappa(priser, n) {
    if (!Array.isArray(priser) || n <= 0) return { pris: 0, överTrappan: false };
    if (n <= priser.length) return { pris: priser[n - 1], överTrappan: false };
    return { pris: priser[priser.length - 1], överTrappan: true };
  }

  function alla(grupper) {
    return (grupper || []).reduce(function (lista, grupp) {
      return lista.concat(grupp.trappor || []);
    }, []);
  }

  function allaTillägg(grupper) {
    return (grupper || []).reduce(function (lista, grupp) {
      return lista.concat(grupp.tillägg || []);
    }, []);
  }

  /**
   * Vad passen skulle kosta om varje klass betalades för sig, till enkelpris —
   * jämförelsetalet som visar vad det är värt att dansa mer än en dans.
   */
  function enkelpris(regler, antal) {
    let summa = 0;
    alla(regler.grupper).concat(allaTillägg(regler.grupper)).forEach(function (t) {
      const n = antal[t.nyckel] || 0;
      if (n > 0 && Array.isArray(t.priser) && t.priser.length) summa += n * t.priser[0];
    });
    return summa;
  }

  /** Prissätter en grupp (t.ex. dans) — det billigaste av trapporna och paketen vinner. */
  function prisaGrupp(grupp, antal, varningar, spår) {
    const trappor = grupp.trappor || [];
    const trapprader = [];
    let trappsumma = 0;
    let aktiv = false;

    trappor.forEach(function (t) {
      const n = antal[t.nyckel] || 0;
      if (n <= 0) return;
      aktiv = true;
      const r = trappa(t.priser, n);
      trappsumma += r.pris;
      trapprader.push({ namn: t.namn, detalj: gånger(n), belopp: r.pris, typ: 'avgift' });
      spår.push({
        steg: 'Trappa',
        text: t.namn + ' · ' + gånger(n),
        not: 'steg ' + Math.min(n, t.priser.length) + ' av ' + t.priser.length,
        belopp: r.pris,
        tillämpad: true
      });
      if (r.överTrappan) {
        varningar.push('Prislistan sätter inget pris för ' + gånger(n) + ' i ' +
          t.namn.toLowerCase() + '. Högsta steget (' + gånger(t.priser.length) +
          ') används — stäm av med skolan.');
      }
    });

    if (!aktiv) return { rader: [], summa: 0, trappsumma: 0, aktiv: false };

    // Ett paket gäller bara när elevens antal matchar paketet exakt.
    let bästaPaket = null;
    (grupp.paket || []).forEach(function (p) {
      const matchar = trappor.every(function (t) {
        return (antal[t.nyckel] || 0) === (p.antal[t.nyckel] || 0);
      });
      if (matchar && (bästaPaket === null || p.pris < bästaPaket.pris)) bästaPaket = p;
    });

    let rader = trapprader;
    let summa = trappsumma;

    if ((grupp.paket || []).length) {
      if (!bästaPaket) {
        spår.push({
          steg: 'Paketpris',
          text: 'Antalen matchar inget paketpris i ' + grupp.namn.toLowerCase(),
          belopp: null, tillämpad: false
        });
      } else if (bästaPaket.pris < trappsumma) {
        rader = [{
          namn: bästaPaket.namn,
          detalj: 'paketpris i stället för ' + trappsumma + ' kr',
          belopp: bästaPaket.pris,
          typ: 'avgift'
        }];
        summa = bästaPaket.pris;
        spår.push({
          steg: 'Paketpris',
          text: '«' + bästaPaket.namn + '» kostar ' + kronor(bästaPaket.pris) +
                ' — trapporna hade gett ' + kronor(trappsumma),
          not: 'paketet ersätter trappraderna ovan',
          belopp: bästaPaket.pris - trappsumma, tillämpad: true
        });
      } else {
        spår.push({
          steg: 'Paketpris',
          text: '«' + bästaPaket.namn + '» ' + kronor(bästaPaket.pris) +
                ' är inte billigare än trapporna ' + kronor(trappsumma),
          belopp: null, tillämpad: false
        });
      }
    }

    (grupp.tillägg || []).forEach(function (t) {
      const n = antal[t.nyckel] || 0;
      if (n <= 0) return;
      const r = trappa(t.priser, n);
      summa += r.pris;
      rader.push({
        namn: t.namn, detalj: n === 1 ? 'ett pass' : n + ' pass',
        belopp: r.pris, typ: 'avgift'
      });
      spår.push({
        steg: 'Tillägg',
        text: t.namn + ' · ' + (n === 1 ? 'ett pass' : n + ' pass'),
        belopp: r.pris, tillämpad: true
      });
      if (r.överTrappan) {
        varningar.push('Prislistan sätter inget tillägg för ' + n + ' ' +
          t.namn.toLowerCase() + '. Högsta steget används — stäm av med skolan.');
      }
    });

    return { rader: rader, summa: summa, trappsumma: trappsumma, aktiv: true };
  }

  function prisaElev(elev, regler) {
    const antal = elev.antal || {};
    const varningar = [];
    const spår = [];
    const grupper = regler.grupper || [];

    // 1. Styckvis pris, grupp för grupp.
    let rader = [];
    let summa = 0;
    let aktivaGrupper = 0;
    grupper.forEach(function (grupp) {
      const g = prisaGrupp(grupp, antal, varningar, spår);
      if (!g.aktiv) return;
      aktivaGrupper++;
      rader = rader.concat(g.rader);
      summa += g.summa;
    });

    const harPass = aktivaGrupper > 0;

    // 2. Komborabatt när eleven har pass i minst två grupper.
    const kombo = regler.komborabatt;
    let styckvisRader = rader;
    let styckvis = summa;
    if (kombo && kombo.belopp > 0 && harPass) {
      if (aktivaGrupper >= 2) {
        styckvis -= kombo.belopp;
        styckvisRader = rader.concat([{
          namn: kombo.namn, detalj: '', belopp: -kombo.belopp, typ: 'rabatt'
        }]);
        spår.push({
          steg: 'Komborabatt',
          text: 'Pass i både dans och pole/hoop',
          belopp: -kombo.belopp, tillämpad: true
        });
      } else {
        spår.push({
          steg: 'Komborabatt',
          text: 'Komborabatten kräver pass i två grupper — här finns bara en',
          belopp: null, tillämpad: false
        });
      }
    }

    // 3. VIP väljs när den täcker allt eleven går på och blir billigare.
    const alternativ = [];
    let valdVip = null;
    if (harPass) {
      const använda = alla(grupper)
        .filter(function (t) { return (antal[t.nyckel] || 0) > 0; });

      (regler.vip || []).forEach(function (vip) {
        const utanför = använda.filter(function (t) {
          return (vip.täcker || []).indexOf(t.nyckel) === -1;
        });
        if (utanför.length) {
          spår.push({
            steg: 'VIP',
            text: vip.namn + ' täcker inte ' +
                  utanför.map(function (t) { return t.namn.toLowerCase(); }).join(' och '),
            belopp: null, tillämpad: false
          });
          return;
        }
        alternativ.push({ nyckel: vip.id, namn: vip.namn, pris: vip.pris });
        if (regler.automatiskVip === false) return;
        if (vip.pris >= styckvis) {
          spår.push({
            steg: 'VIP',
            text: vip.namn + ' ' + kronor(vip.pris) + ' — inte billigare än ' + kronor(styckvis),
            belopp: null, tillämpad: false
          });
          return;
        }
        if (valdVip === null || vip.pris < valdVip.pris) valdVip = vip;
      });
    }

    if (valdVip) {
      spår.push({
        steg: 'VIP',
        text: valdVip.namn + ' ' + kronor(valdVip.pris) + ' — billigare än ' + kronor(styckvis),
        not: 'ersätter allt ovan',
        belopp: valdVip.pris - styckvis, tillämpad: true
      });
      rader = [{
        namn: valdVip.namn,
        detalj: 'billigare än ' + styckvis + ' kr styckvis',
        belopp: valdVip.pris, typ: 'avgift'
      }];
      summa = valdVip.pris;
      if (kombo && kombo.gällerVidVip && aktivaGrupper >= 2) {
        summa -= kombo.belopp;
        rader.push({ namn: kombo.namn, detalj: '', belopp: -kombo.belopp, typ: 'rabatt' });
      }
    } else {
      rader = styckvisRader;
      summa = styckvis;
    }

    const kursavgift = summa;
    const enkelsumma = enkelpris(regler, antal);

    // 4. Medlemsavgift för nya elever.
    const medlem = regler.medlemsavgift || {};
    if (harPass && elev.nyElev && medlem.belopp > 0) {
      rader.push({
        namn: medlem.namn || 'Medlemsavgift',
        detalj: 'ny elev', belopp: medlem.belopp, typ: 'medlem'
      });
      summa += medlem.belopp;
      spår.push({
        steg: 'Medlemsavgift',
        text: (medlem.villkor || 'Ny elev'), belopp: medlem.belopp, tillämpad: true
      });
    }

    // 5. Drop-in läggs på styckvis och påverkas inte av rabatter eller VIP.
    const dropIn = elev.dropIn || {};
    alla(grupper).concat(allaTillägg(grupper)).forEach(function (t) {
      const n = dropIn[t.nyckel] || 0;
      if (n <= 0 || !t.dropIn) return;
      const belopp = n * t.dropIn;
      summa += belopp;
      rader.push({
        namn: 'Drop-in · ' + t.namn, detalj: n + ' × ' + t.dropIn + ' kr',
        belopp: belopp, typ: 'dropin'
      });
      spår.push({
        steg: 'Drop-in',
        text: t.namn + ' · ' + n + ' × ' + kronor(t.dropIn),
        not: 'påverkas inte av rabatter eller VIP',
        belopp: belopp, tillämpad: true
      });
    });

    // Alternativen, för jämförelsetabellen i demon. Markeringen följer vilken väg
    // motorn faktiskt tog — två alternativ kan landa på samma pris utan att båda
    // är det som valdes.
    if (harPass) {
      alternativ.unshift({ nyckel: 'regler', namn: 'Enligt trappor, paket och rabatter', pris: styckvis });
      alternativ.unshift({ nyckel: 'enkel', namn: 'Varje klass för sig, till enkelpris', pris: enkelsumma });
      const vald = valdVip ? valdVip.id : 'regler';
      alternativ.forEach(function (a) { a.valt = a.nyckel === vald; });
    }

    return {
      namn: (elev.namn || '').trim(),
      rader: rader,
      summa: summa,
      harPass: harPass,
      styckvis: styckvis,
      valdVip: valdVip,
      kursavgift: kursavgift,
      enkelpris: enkelsumma,
      besparing: Math.max(0, enkelsumma - kursavgift),
      antalPass: Object.keys(antal).reduce(function (s, k) { return s + (antal[k] || 0); }, 0),
      alternativ: alternativ,
      spår: spår,
      varningar: varningar
    };
  }

  /** @param {{elever: Array}} familj */
  function beräkna(familj, regler) {
    const elever = (familj.elever || []).map(function (elev, i) {
      const rad = prisaElev(elev, regler);
      if (!rad.namn) rad.namn = 'Elev ' + (i + 1);
      return rad;
    });

    const dansande = elever.filter(function (e) { return e.harPass; });
    let summa = elever.reduce(function (s, e) { return s + e.summa; }, 0);

    const familjerabatt = regler.familjerabatt;
    let rabattrad = null;
    if (familjerabatt && familjerabatt.belopp > 0 &&
        dansande.length >= (familjerabatt.minstAntalElever || 2)) {
      summa -= familjerabatt.belopp;
      rabattrad = {
        namn: familjerabatt.namn, detalj: dansande.length + ' dansande i familjen',
        belopp: -familjerabatt.belopp, typ: 'rabatt'
      };
    }

    const varningar = [];
    elever.forEach(function (e) {
      e.varningar.forEach(function (v) {
        if (varningar.indexOf(v) === -1) varningar.push(v);
      });
    });

    let besparing = elever.reduce(function (s, e) { return s + e.besparing; }, 0);
    if (rabattrad) besparing += familjerabatt.belopp;

    return {
      elever: elever,
      familjerabatt: rabattrad,
      antalDansande: dansande.length,
      antalPass: elever.reduce(function (s, e) { return s + e.antalPass; }, 0),
      enkelpris: elever.reduce(function (s, e) { return s + e.enkelpris; }, 0),
      besparing: besparing,
      total: Math.max(0, summa),
      varningar: varningar
    };
  }

  function formateraKr(belopp) {
    const tecken = belopp < 0 ? '−' : '';
    return tecken + kronor(Math.abs(belopp));
  }

  const api = {
    beräkna: beräkna, prisaElev: prisaElev, enkelpris: enkelpris,
    formateraKr: formateraKr, trappa: trappa
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.DanceCalc = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
