/* Divisional charts, Ashtakavarga, Chara Karakas, Pratyantar dasha, daily Tara/Chandra bala. Attaches to Vedic. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./vedic.js'));
  else factory(root.Vedic);
})(typeof self !== 'undefined' ? self : this, function (V) {
  const A = V.A, norm = V.norm, sign = V.signOf;
  const SEVEN = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'];

  /* ---- Parashari divisional charts: sidereal longitude -> sign index ---- */
  const part = (l, n) => Math.floor((norm(l) % 30) / (30 / n));
  const odd = (s) => s % 2 === 0; // Aries (index 0) is an odd sign
  const VARGA = {
    D1: { name: 'Rashi', use: 'overall life', f: (l) => sign(l) },
    D2: { name: 'Hora', use: 'wealth', f: (l) => ((part(l, 2) === 0) === odd(sign(l)) ? 4 : 3) },
    D3: { name: 'Drekkana', use: 'siblings, courage', f: (l) => (sign(l) + 4 * part(l, 3)) % 12 },
    D4: { name: 'Chaturthamsa', use: 'property, fortune', f: (l) => (sign(l) + 3 * part(l, 4)) % 12 },
    D7: { name: 'Saptamsa', use: 'children', f: (l) => (sign(l) + (odd(sign(l)) ? 0 : 6) + part(l, 7)) % 12 },
    D9: { name: 'Navamsa', use: 'marriage, inner strength', f: (l) => V.navamsaSign(l) },
    D10: { name: 'Dasamsa', use: 'career', f: (l) => (sign(l) + (odd(sign(l)) ? 0 : 8) + part(l, 10)) % 12 },
    D12: { name: 'Dwadasamsa', use: 'parents', f: (l) => (sign(l) + part(l, 12)) % 12 },
    D30: { name: 'Trimsamsa', use: 'difficulties', f: (l) => { const d = norm(l) % 30, t = odd(sign(l)) ? [[5, 0], [10, 10], [18, 8], [25, 2], [30, 6]] : [[5, 1], [12, 5], [20, 11], [25, 9], [30, 7]]; return t.find((x) => d < x[0])[1]; } }
  };
  function varga(k, key) {
    const f = VARGA[key].f, signs = {};
    V.PLANETS.forEach((p) => { const s = f(k.planets[p].lon); (signs[s] = signs[s] || []).push(p); });
    return { key, name: VARGA[key].name, use: VARGA[key].use, lagna: f(k.lagna.lon), signs };
  }

  /* ---- Ashtakavarga (Parashara): houses counted from each contributor that give a bindu ---- */
  const T = (s) => s.split(' ').map((x) => x.split(',').map(Number)); // order: Su Mo Ma Me Ju Ve Sa Lagna
  const AV = {
    Su: T('1,2,4,7,8,9,10,11 3,6,10,11 1,2,4,7,8,9,10,11 3,5,6,9,10,11,12 5,6,9,11 6,7,12 1,2,4,7,8,9,10,11 3,4,6,10,11,12'),
    Mo: T('3,6,7,8,10,11 1,3,6,7,10,11 2,3,5,6,9,10,11 1,3,4,5,7,8,10,11 1,4,7,8,10,11,12 3,4,5,7,9,10,11 3,5,6,11 3,6,10,11'),
    Ma: T('3,5,6,10,11 3,6,11 1,2,4,7,8,10,11 3,5,6,11 6,10,11,12 6,8,11,12 1,4,7,8,9,10,11 1,3,6,10,11'),
    Me: T('5,6,9,11,12 2,4,6,8,10,11 1,2,4,7,8,9,10,11 1,3,5,6,9,10,11,12 6,8,11,12 1,2,3,4,5,8,9,11 1,2,4,7,8,9,10,11 1,2,4,6,8,10,11'),
    Ju: T('1,2,3,4,7,8,9,10,11 2,5,7,9,11 1,2,4,7,8,10,11 1,2,4,5,6,9,10,11 1,2,3,4,7,8,10,11 2,5,6,9,10,11 3,5,6,12 1,2,4,5,6,7,9,10,11'),
    Ve: T('8,11,12 1,2,3,4,5,8,9,11,12 3,5,6,9,11,12 3,5,6,9,11 5,8,9,10,11 1,2,3,4,5,8,9,10,11 3,4,5,8,9,10,11 1,2,3,4,5,8,9,11'),
    Sa: T('1,2,4,7,8,10,11 3,6,11 3,5,6,10,11,12 6,8,9,10,11,12 5,6,11,12 6,11,12 3,5,6,11 1,3,4,6,10,11')
  };
  const AV_TOTALS = { Su: 48, Mo: 49, Ma: 39, Me: 54, Ju: 56, Ve: 52, Sa: 39 };
  function ashtakavarga(k) {
    const from = SEVEN.map((p) => k.planets[p].sign).concat(k.lagna.sign), bav = {}, sav = new Array(12).fill(0);
    SEVEN.forEach((p) => {
      const row = new Array(12).fill(0);
      AV[p].forEach((houses, i) => houses.forEach((h) => { row[(from[i] + h - 1) % 12]++; }));
      bav[p] = row; row.forEach((v, s) => (sav[s] += v));
    });
    return { bav, sav };
  }

  /* ---- Jaimini 7 chara karakas (by degrees travelled within the sign) ---- */
  const KARAKA = ['Atma (self)', 'Amatya (career)', 'Bhratri (siblings)', 'Matri (mother)', 'Putra (children)', 'Gnati (obstacles)', 'Dara (spouse)'];
  const charaKarakas = (k) => SEVEN.slice().sort((a, b) => (norm(k.planets[b].lon) % 30) - (norm(k.planets[a].lon) % 30)).map((p, i) => ({ karaka: KARAKA[i], planet: p }));

  /* ---- Pratyantar (3rd level) periods inside one antardasha ---- */
  const ORDER = ['Ke', 'Ve', 'Su', 'Mo', 'Ma', 'Ra', 'Ju', 'Sa', 'Me'], YRS = { Ke: 7, Ve: 20, Su: 6, Mo: 10, Ma: 7, Ra: 18, Ju: 16, Sa: 19, Me: 17 };
  function pratyantar(ad) {
    let s = ad.start; const len = ad.end - ad.start, i0 = ORDER.indexOf(ad.lord);
    return ORDER.map((_, j) => { const lord = ORDER[(i0 + j) % 9], e = s + len * YRS[lord] / 120, o = { lord, start: s, end: e }; s = e; return o; });
  }

  /* ---- Daily Tara bala & Chandra bala (from birth star / birth Moon sign) ---- */
  const TARA = [['Janma', 'జన్మ', 0], ['Sampat', 'సంపత్', 1], ['Vipat', 'విపత్', -1], ['Kshema', 'క్షేమ', 1], ['Pratyak', 'ప్రత్యక్', -1], ['Sadhana', 'సాధన', 1], ['Naidhana', 'నైధన', -1], ['Mitra', 'మిత్ర', 1], ['Parama Mitra', 'పరమ మిత్ర', 1]];
  const CHANDRA = [1, 0, 1, -1, 0, 1, 1, -1, 0, 1, 1, -1]; // moon house 1..12 from birth Moon sign
  function dayBala(birthMoonLon, ms) {
    const t = A.MakeTime(new Date(ms)), moon = V.sidLon('Mo', t);
    const tara = ((V.nakOf(moon) - V.nakOf(birthMoonLon) + 27) % 27) % 9, house = ((sign(moon) - sign(birthMoonLon) + 12) % 12) + 1;
    const tv = TARA[tara][2], cv = CHANDRA[house - 1], score = tv + cv;
    return { ms, tara: TARA[tara][0], taraTe: TARA[tara][1], taraGood: tv, house, chandraGood: cv, nak: V.NAK[V.nakOf(moon)], verdict: score >= 2 ? 'Favourable' : score <= -1 ? 'Be careful' : 'Mixed / ordinary' };
  }

  Object.assign(V, { VARGA, varga, ashtakavarga, AV_TOTALS, charaKarakas, pratyantar, dayBala });
  return V;
});
