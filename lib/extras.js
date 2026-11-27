/* Extras: Ashta-koota matching + transit (gochara) timing. Attaches to Vedic. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./vedic.js'));
  else factory(root.Vedic);
})(typeof self !== 'undefined' ? self : this, function (V) {
  const A = V.A, norm = V.norm, signOf = V.signOf, DAY = 86400000;
  const R = V.RASHI, PN = V.PNAME;

  /* ================= ASHTA KOOTA ================= */
  const VARNA = [3, 2, 1, 4, 3, 2, 1, 4, 3, 2, 1, 4]; // by moon sign: Kshatriya=3, Vaishya=2, Shudra=1, Brahmin=4
  const VARNA_N = { 4: 'Brahmin', 3: 'Kshatriya', 2: 'Vaishya', 1: 'Shudra' };
  const VASHYA_G = ['Chatushpada', 'Manava', 'Jalachara', 'Vanachara', 'Keeta'];
  function vashyaGroup(lon) {
    const s = signOf(lon), first = (norm(lon) % 30) < 15;
    return [0, 0, 1, 2, 3, 1, 1, 4, first ? 1 : 0, first ? 0 : 2, 1, 2][s];
  }
  // rows = BRIDE, cols = GROOM (Ch, Ma, Ja, Va, Ke) — identical on freehoroscopesonline.in and vedicreport.com
  const VASHYA_M = [[2, 1, 1, 1.5, 1], [1, 2, 1.5, 0, 1], [1, 1.5, 2, 1, 1], [0, 0, 0, 2, 0], [1, 1, 1, 0, 2]];
  const YONI = ['Horse','Elephant','Sheep','Serpent','Serpent','Dog','Cat','Sheep','Cat','Rat','Rat','Cow','Buffalo','Tiger','Buffalo','Tiger','Deer','Deer','Dog','Monkey','Mongoose','Monkey','Lion','Horse','Lion','Cow','Elephant'];
  const YONI_SEX = 'MMFMFFFMMMFMFFMMFMMMMFFFMFF';
  const YONI_ENEMY = [['Cow','Tiger'],['Elephant','Lion'],['Horse','Buffalo'],['Dog','Deer'],['Serpent','Mongoose'],['Monkey','Sheep'],['Cat','Rat']];
  const YONI_ORDER = ['Horse','Elephant','Sheep','Serpent','Dog','Cat','Rat','Cow','Buffalo','Tiger','Deer','Monkey','Mongoose','Lion'];
  // rows = BRIDE, cols = GROOM — saravali.github.io/astrology/koota_yoni.html (Maitreya version); asymmetric by design
  const YONI_M = [
    [4,2,2,3,2,2,2,1,0,1,3,3,2,1],[2,4,3,3,2,2,2,2,3,1,2,3,2,0],[2,3,4,2,1,2,1,3,3,1,2,0,3,1],[3,3,2,4,2,1,1,1,1,2,2,2,0,2],
    [2,2,1,2,4,2,1,2,2,1,0,2,1,1],[2,2,2,1,2,4,0,2,2,1,3,3,2,1],[2,2,1,1,1,0,4,2,2,2,2,2,1,2],[1,2,3,1,2,2,2,4,3,0,3,2,2,1],
    [0,3,3,1,2,2,2,3,4,1,2,2,2,1],[1,1,1,2,1,1,2,0,1,4,1,1,2,1],[1,2,2,2,0,3,2,3,2,1,4,2,2,1],[3,3,0,2,2,3,2,2,2,1,2,4,3,2],
    [2,2,3,0,1,2,1,2,2,2,2,3,4,2],[1,0,1,2,1,1,2,1,2,1,1,2,2,4]];
  const yoniScore = (groomAnimal, brideAnimal) => YONI_M[YONI_ORDER.indexOf(brideAnimal)][YONI_ORDER.indexOf(groomAnimal)];
  const GANA = 'DMRMDMDDRRMMDRDRDRRMMDRRMMD'; // per nakshatra
  const GANA_N = { D: 'Deva', M: 'Manushya', R: 'Rakshasa' };
  const GANA_M = { DD: 6, DM: 6, DR: 0, MD: 5, MM: 6, MR: 0, RD: 1, RM: 0, RR: 6 }; // key = groom+bride; DM/RM cells differ between sources (see README)
  const FR = { Su: { f: ['Mo','Ma','Ju'], e: ['Ve','Sa'] }, Mo: { f: ['Su','Me'], e: [] }, Ma: { f: ['Su','Mo','Ju'], e: ['Me'] }, Me: { f: ['Su','Ve'], e: ['Mo'] }, Ju: { f: ['Su','Mo','Ma'], e: ['Me','Ve'] }, Ve: { f: ['Me','Sa'], e: ['Su','Mo'] }, Sa: { f: ['Me','Ve'], e: ['Su','Mo','Ma'] } };
  const rel = (a, b) => (a === b ? 'f' : FR[a].f.includes(b) ? 'f' : FR[a].e.includes(b) ? 'e' : 'n');
  function maitri(la, lb) {
    if (la === lb) return 5;
    const k = [rel(la, lb), rel(lb, la)].sort().join('');
    return { ff: 5, fn: 4, nn: 3, ef: 1, en: 0.5, ee: 0 }[k];
  }
  const nadiOf = (n) => ['Adi', 'Madhya', 'Antya', 'Antya', 'Madhya', 'Adi'][n % 6];

  function kootas(boyMoonLon, girlMoonLon) {
    const bn = V.nakOf(boyMoonLon), gn = V.nakOf(girlMoonLon), bs = signOf(boyMoonLon), gs = signOf(girlMoonLon);
    const out = [];
    const add = (name, te, max, got, note, dosha) => out.push({ name, te, max, got, note, dosha: !!dosha });
    add('Varna', 'వర్ణం', 1, VARNA[bs] >= VARNA[gs] ? 1 : 0, `Groom ${VARNA_N[VARNA[bs]]}, Bride ${VARNA_N[VARNA[gs]]} — ego/work compatibility`);
    const bv = vashyaGroup(boyMoonLon), gv = vashyaGroup(girlMoonLon);
    add('Vashya', 'వశ్యం', 2, VASHYA_M[gv][bv], `${VASHYA_G[bv]} × ${VASHYA_G[gv]} — mutual attraction & control`);
    const t1 = (((bn - gn + 27) % 27) + 1) % 9, t2 = (((gn - bn + 27) % 27) + 1) % 9;
    const bad = (r) => [3, 5, 7].includes(r);
    const tara = (bad(t1) ? 0 : 1.5) + (bad(t2) ? 0 : 1.5);
    add('Tara', 'తార', 3, tara, 'Birth-star harmony: health & fortune of the couple');
    const yb = YONI[bn], yg = YONI[gn]; let ys = yoniScore(yb, yg);
    add('Yoni', 'యోని', 4, ys, `${yb} × ${yg} — physical/intimate compatibility`);
    const lb = V.SIGN_LORD[bs], lg = V.SIGN_LORD[gs];
    add('Graha Maitri', 'గ్రహమైత్రి', 5, maitri(lb, lg), `Moon-sign lords ${PN[lb]} × ${PN[lg]} — mental wavelength`);
    const gb = GANA[bn], gg = GANA[gn];
    add('Gana', 'గణం', 6, GANA_M[gb + gg], `${GANA_N[gb]} × ${GANA_N[gg]} — temperament`);
    const d = ((bs - gs + 12) % 12) + 1, e = ((gs - bs + 12) % 12) + 1, bd = [2, 12, 5, 9, 6, 8].includes(d);
    add('Bhakoot', 'భకూట్', 7, bd ? 0 : 7, bd ? `Moon signs are in ${Math.min(d, e)}/${Math.max(d, e)} relation — Bhakoot dosha (finances/health/family harmony)` : 'Moon signs well placed — emotional & financial harmony', bd);
    const nb = nadiOf(bn), ng = nadiOf(gn);
    add('Nadi', 'నాడి', 8, nb === ng ? 0 : 8, nb === ng ? `Both ${nb} Nadi — Nadi dosha (health/progeny concerns)` : `${nb} × ${ng} — genetic/health compatibility good`, nb === ng);
    return out;
  }
  function match(boyK, girlK) {
    const ks = kootas(boyK.planets.Mo.lon, girlK.planets.Mo.lon);
    const total = ks.reduce((s, k) => s + k.got, 0);
    const verdict = total >= 32 ? 'Excellent match' : total >= 25 ? 'Very good match' : total >= 18 ? 'Acceptable match' : 'Below the traditional minimum (18)';
    const notes = [];
    const bm = boyK.mangal, gm = girlK.mangal;
    if (bm.present !== gm.present && !(bm.mitigated || gm.mitigated)) notes.push('Mangal dosha is present in only one chart — traditionally balanced with a partner who also has it, or by remedies.');
    else if (bm.present && gm.present) notes.push('Mangal dosha present in both charts — traditionally considered cancelled.');
    ks.filter(k => k.dosha).forEach(k => notes.push(`${k.name} dosha: ${k.note}. Classical exceptions exist (e.g. same Moon-sign lord, different pada/nakshatra) — consult a pandit.`));
    const b7 = boyK.houses[6].lord, g7 = girlK.houses[6].lord;
    notes.push(`Groom 7th lord ${PN[b7]} sits in house ${boyK.planets[b7].house}; Bride 7th lord ${PN[g7]} sits in house ${girlK.planets[g7].house}.`);
    return { kootas: ks, total, max: 36, percent: Math.round(total / 36 * 100), verdict, notes };
  }

  /* ================= TRANSITS ================= */
  const FAV = { Su: [3, 6, 10, 11], Mo: [1, 3, 6, 7, 10, 11], Ma: [3, 6, 11], Me: [2, 4, 6, 8, 10, 11], Ju: [2, 5, 7, 9, 11], Ve: [1, 2, 3, 4, 5, 8, 9, 11, 12], Sa: [3, 6, 11], Ra: [3, 6, 10, 11], Ke: [3, 6, 11] };
  function gochara(k, nowMs) {
    const t = A.MakeTime(new Date(nowMs)), m = k.moonSign;
    return V.PLANETS.map(p => {
      const l = V.sidLon(p, t), s = signOf(l), h = ((s - m + 12) % 12) + 1, hl = ((s - k.lagna.sign + 12) % 12) + 1;
      return { p, name: PN[p], nameTe: V.PNAME_TE[p], sign: R[s], signIdx: s, deg: (norm(l) % 30).toFixed(1), houseFromMoon: h, houseFromLagna: hl, favourable: FAV[p].includes(h) };
    });
  }
  function ingresses(p, fromMs, years, stepDays) {
    stepDays = stepDays || (p === 'Ra' ? 10 : 5);
    const out = [], end = fromMs + years * 365.25 * DAY; let prev = signOf(V.sidLon(p, A.MakeTime(new Date(fromMs)))), t = fromMs;
    while (t < end) {
      const nt = t + stepDays * DAY, cur = signOf(V.sidLon(p, A.MakeTime(new Date(nt))));
      if (cur !== prev) {
        let lo = t, hi = nt; for (let i = 0; i < 20; i++) { const mid = (lo + hi) / 2; if (signOf(V.sidLon(p, A.MakeTime(new Date(mid)))) === prev) lo = mid; else hi = mid; }
        out.push({ p, at: hi, from: R[prev], to: R[cur], toIdx: cur }); prev = cur;
      }
      t = nt;
    }
    return out;
  }
  const jupInfluence = (js, target) => [0, 4, 6, 8].includes(((target - js + 12) % 12));
  const satInfluence = (ss, target) => [0, 2, 6, 9].includes(((target - ss + 12) % 12));
  const AREAS = { marriage: { h: 7, te: 'వివాహం' }, children: { h: 5, te: 'సంతానం' }, career: { h: 10, te: 'వృత్తి' }, gains: { h: 11, te: 'లాభం' } };
  function doubleTransit(k, house, fromMs, years) {
    const target = (k.lagna.sign + house - 1) % 12, step = 5 * DAY, end = fromMs + years * 365.25 * DAY, wins = []; let cur = null;
    for (let t = fromMs; t <= end; t += step) {
      const tm = A.MakeTime(new Date(t)), js = signOf(V.sidLon('Ju', tm)), ss = signOf(V.sidLon('Sa', tm));
      const on = jupInfluence(js, target) && satInfluence(ss, target);
      if (on && !cur) cur = { start: t, jup: R[js], sat: R[ss] };
      if (!on && cur) { cur.end = t; wins.push(cur); cur = null; }
    }
    if (cur) { cur.end = end; wins.push(cur); }
    return wins.filter(w => w.end - w.start > 20 * DAY);
  }
  function sigWindows(k, house) { // dasha significators for an area
    const lord = k.houses[house - 1].lord, set = [lord, ...k.houses[house - 1].planets];
    set.push({ 7: 'Ve', 5: 'Ju', 10: 'Su', 11: 'Ju' }[house]);
    return [...new Set(set)];
  }
  function dashaAt(k, ms) { const md = k.dasha.find(x => ms >= x.start && ms < x.end); if (!md) return null; const ad = md.ads.find(x => ms >= x.start && ms < x.end); return { md: md.lord, ad: ad && ad.lord }; }
  function timing(k, area, fromMs, years) {
    const house = AREAS[area].h, sig = sigWindows(k, house);
    return doubleTransit(k, house, fromMs, years).map(w => {
      const mid = (w.start + w.end) / 2, d = dashaAt(k, mid) || {};
      const dm = sig.includes(d.md), da = sig.includes(d.ad);
      const strength = dm && da ? 'Very strong' : dm || da ? 'Strong' : 'Supportive (dasha not aligned)';
      return Object.assign({}, w, { dasha: d, strength, score: dm && da ? 3 : dm || da ? 2 : 1 });
    });
  }
  function sadeSatiTimeline(k, fromYears, toYears) {
    const s0 = k.utc + fromYears * 365.25 * DAY, s1 = k.utc + toYears * 365.25 * DAY, m = k.moonSign;
    const ings = ingresses('Sa', s0, toYears - fromYears, 20), ev = [];
    let sign = signOf(V.sidLon('Sa', A.MakeTime(new Date(s0)))), cur = null, inS = [11, 0, 1].includes((sign - m + 12) % 12);
    if (inS) cur = { start: s0 };
    ings.forEach(g => { const now = [11, 0, 1].includes((g.toIdx - m + 12) % 12); if (now && !inS) cur = { start: g.at }; if (!now && inS && cur) { cur.end = g.at; ev.push(cur); cur = null; } inS = now; });
    if (cur) { cur.end = s1; ev.push(cur); }
    return ev.reduce((a, x) => { const l = a[a.length - 1]; if (l && x.start - l.end < 400 * DAY) l.end = x.end; else a.push(x); return a; }, []);
  }
  function transitReport(k, nowMs, years) {
    years = years || 3; const out = { now: gochara(k, nowMs), ingress: [], windows: {} };
    ['Ju', 'Sa', 'Ra'].forEach(p => out.ingress.push(...ingresses(p, nowMs, years)));
    out.ingress.sort((a, b) => a.at - b.at);
    Object.keys(AREAS).forEach(a => out.windows[a] = timing(k, a, nowMs, years));
    out.sadeSati = sadeSatiTimeline(k, Math.max(0, (nowMs - k.utc) / (365.25 * DAY) - 8), (nowMs - k.utc) / (365.25 * DAY) + 25);
    return out;
  }

  V.match = match; V.kootas = kootas; V.transitReport = transitReport; V.gochara = gochara; V.AREAS = AREAS; V.timing = timing;
  return V;
});
