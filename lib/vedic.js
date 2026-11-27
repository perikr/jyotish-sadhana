/* Vedic engine — Lahiri sidereal, whole-sign houses, mean node, Vimshottari.
   Depends on Astronomy Engine (MIT). Works in browser (global Astronomy) and Node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('astronomy-engine'));
  else root.Vedic = factory(root.Astronomy);
})(typeof self !== 'undefined' ? self : this, function (A) {
  const RAD = Math.PI / 180, DAY = 86400000;
  const norm = (x) => ((x % 360) + 360) % 360;
  const diff180 = (x) => { x = norm(x); return x > 180 ? x - 360 : x; };

  const RASHI = ['Mesha','Vrishabha','Mithuna','Karka','Simha','Kanya','Tula','Vrishchika','Dhanus','Makara','Kumbha','Meena'];
  const RASHI_TE = ['మేషం','వృషభం','మిథునం','కర్కాటకం','సింహం','కన్య','తుల','వృశ్చికం','ధనుస్సు','మకరం','కుంభం','మీనం'];
  const NAK = ['Ashwini','Bharani','Krittika','Rohini','Mrigashira','Ardra','Punarvasu','Pushya','Ashlesha','Magha','Purva Phalguni','Uttara Phalguni','Hasta','Chitra','Swati','Vishakha','Anuradha','Jyeshtha','Mula','Purva Ashadha','Uttara Ashadha','Shravana','Dhanishta','Shatabhisha','Purva Bhadrapada','Uttara Bhadrapada','Revati'];
  const NAK_TE = ['అశ్విని','భరణి','కృత్తిక','రోహిణి','మృగశిర','ఆరుద్ర','పునర్వసు','పుష్యమి','ఆశ్లేష','మఖ','పుబ్బ','ఉత్తర','హస్త','చిత్త','స్వాతి','విశాఖ','అనూరాధ','జ్యేష్ఠ','మూల','పూర్వాషాఢ','ఉత్తరాషాఢ','శ్రవణం','ధనిష్ఠ','శతభిషం','పూర్వాభాద్ర','ఉత్తరాభాద్ర','రేవతి'];
  const TITHI = ['Pratipada','Dwitiya','Tritiya','Chaturthi','Panchami','Shashthi','Saptami','Ashtami','Navami','Dashami','Ekadashi','Dwadashi','Trayodashi','Chaturdashi'];
  const TITHI_TE = ['పాడ్యమి','విదియ','తదియ','చవితి','పంచమి','షష్ఠి','సప్తమి','అష్టమి','నవమి','దశమి','ఏకాదశి','ద్వాదశి','త్రయోదశి','చతుర్దశి'];
  const MASA_TE = ['చైత్రం','వైశాఖం','జ్యేష్ఠం','ఆషాఢం','శ్రావణం','భాద్రపదం','ఆశ్వయుజం','కార్తీకం','మార్గశిరం','పుష్యం','మాఘం','ఫాల్గుణం'];
  const YOGA = ['Vishkambha','Priti','Ayushman','Saubhagya','Shobhana','Atiganda','Sukarma','Dhriti','Shula','Ganda','Vriddhi','Dhruva','Vyaghata','Harshana','Vajra','Siddhi','Vyatipata','Variyana','Parigha','Shiva','Siddha','Sadhya','Shubha','Shukla','Brahma','Indra','Vaidhriti'];
  const KARANA_CYC = ['Bava','Balava','Kaulava','Taitila','Gara','Vanija','Vishti (Bhadra)'];
  const VARA = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const VARA_TE = ['ఆదివారం','సోమవారం','మంగళవారం','బుధవారం','గురువారం','శుక్రవారం','శనివారం'];
  const MASA = ['Chaitra','Vaishakha','Jyeshtha','Ashadha','Shravana','Bhadrapada','Ashwayuja','Kartika','Margashira','Pushya','Magha','Phalguna'];
  const SAMVATSARA = ['Prabhava','Vibhava','Shukla','Pramodoota','Prajotpatti','Angirasa','Shrimukha','Bhava','Yuva','Dhatru','Ishvara','Bahudhanya','Pramathi','Vikrama','Vrisha','Chitrabhanu','Subhanu','Tarana','Parthiva','Vyaya','Sarvajit','Sarvadhari','Virodhi','Vikriti','Khara','Nandana','Vijaya','Jaya','Manmatha','Durmukhi','Hevilambi','Vilambi','Vikari','Sharvari','Plava','Shubhakrut','Shobhakrut','Krodhi','Vishvavasu','Parabhava','Plavanga','Keelaka','Saumya','Sadharana','Virodhikrut','Paridhavi','Pramadicha','Ananda','Rakshasa','Nala','Pingala','Kalayukti','Siddharthi','Raudri','Durmati','Dundubhi','Rudhirodgari','Raktakshi','Krodhana','Akshaya'];
  const PLANETS = ['Su','Mo','Ma','Me','Ju','Ve','Sa','Ra','Ke'];
  const PNAME = { Su:'Sun', Mo:'Moon', Ma:'Mars', Me:'Mercury', Ju:'Jupiter', Ve:'Venus', Sa:'Saturn', Ra:'Rahu', Ke:'Ketu' };
  const PNAME_TE = { Su:'సూర్యుడు', Mo:'చంద్రుడు', Ma:'కుజుడు', Me:'బుధుడు', Ju:'గురువు', Ve:'శుక్రుడు', Sa:'శని', Ra:'రాహువు', Ke:'కేతువు' };
  const BODY = { Su:'Sun', Mo:'Moon', Ma:'Mars', Me:'Mercury', Ju:'Jupiter', Ve:'Venus', Sa:'Saturn' };
  const SIGN_LORD = ['Ma','Ve','Me','Mo','Su','Me','Ve','Ma','Ju','Sa','Sa','Ju'];
  const EXALT = { Su:0, Mo:1, Ma:9, Me:5, Ju:3, Ve:11, Sa:6 };
  const OWN = { Su:[4], Mo:[3], Ma:[0,7], Me:[2,5], Ju:[8,11], Ve:[1,6], Sa:[9,10] };
  const DASHA_ORDER = ['Ke','Ve','Su','Mo','Ma','Ra','Ju','Sa','Me'];
  const DASHA_YRS = { Ke:7, Ve:20, Su:6, Mo:10, Ma:7, Ra:18, Ju:16, Sa:19, Me:17 };
  const YEAR_MS = 365.25 * DAY;
  const NAK_LEN = 360 / 27;
  const LAHIRI_J2000 = 23.857092; // Lahiri (Chitrapaksha) MEAN ayanamsa at J2000.0 (Swiss Ephemeris value)

  /* ---------- time / timezone ---------- */
  function tzOffsetMs(tz, utcMs) {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year:'numeric', month:'numeric', day:'numeric', hour:'numeric', minute:'numeric', second:'numeric' });
    const p = {}; f.formatToParts(new Date(utcMs)).forEach(x => p[x.type] = +x.value);
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(utcMs / 1000) * 1000;
  }
  function localToUtcMs(y, mo, d, h, mi, tz) {
    const guess = Date.UTC(y, mo - 1, d, h, mi, 0);
    let ms = guess - tzOffsetMs(tz, guess);
    ms = guess - tzOffsetMs(tz, ms);
    return ms;
  }
  function fmtLocal(ms, tz, withDate) {
    const o = { timeZone: tz, hourCycle: 'h23', hour: '2-digit', minute: '2-digit' };
    if (withDate) Object.assign(o, { day: '2-digit', month: 'short' });
    return new Intl.DateTimeFormat('en-GB', o).format(new Date(ms));
  }

  /* ---------- astronomy ---------- */
  function ayanamsa(t) { // mean Lahiri, degrees. T = Julian centuries since J2000 (TT)
    const T = t.tt / 36525;
    return LAHIRI_J2000 + (5028.796195 * T + 1.1054348 * T * T) / 3600;
  }
  const ayanTrue = (t) => ayanamsa(t) + A.e_tilt(t).dpsi / 3600; // for longitudes referred to the true equinox
  // tropical ecliptic longitude of date (true equinox of date handled by Astronomy.Ecliptic input conversion)
  function tropLon(name, t) {
    if (name === 'Mo') return norm(A.EclipticGeoMoon(t).lon);
    if (name === 'Su') return norm(A.SunPosition(t).elon);
    const v = A.GeoVector(BODY[name], t, true);
    return norm(eclipticOfDate(v, t));
  }
  function eclipticOfDate(vEQJ, t) {
    // rotate J2000 equatorial → true equator of date → ecliptic of date
    const eqd = A.Rotation_EQJ_EQD(t);
    const ecl = A.Rotation_EQJ_ECT(t);
    const r = A.RotateVector(ecl, vEQJ);
    return Math.atan2(r.y, r.x) / RAD;
  }
  function meanNode(t) { // mean ascending node (Rahu), tropical of date
    const T = t.tt / 36525;
    return norm(125.04455501 - 1934.13626197 * T + 0.00207561 * T * T);
  }
  function sidLon(name, t) {
    if (name === 'Ra') return norm(meanNode(t) - ayanamsa(t));
    if (name === 'Ke') return norm(meanNode(t) + 180 - ayanamsa(t));
    return norm(tropLon(name, t) - ayanTrue(t));
  }
  function isRetro(name, t) {
    if (name === 'Su' || name === 'Mo') return false;
    if (name === 'Ra' || name === 'Ke') return true;
    const a = new Date(t.date.getTime() - 0.5 * DAY), b = new Date(t.date.getTime() + 0.5 * DAY);
    return diff180(tropLon(name, A.MakeTime(b)) - tropLon(name, A.MakeTime(a))) < 0;
  }
  function ascendant(t, lat, lon) { // tropical ascendant, degrees
    const gast = A.SiderealTime(t); // hours
    const ramc = norm(gast * 15 + lon) * RAD;
    const eps = A.e_tilt(t).tobl * RAD;
    const phi = lat * RAD;
    const y = Math.cos(ramc), x = -(Math.sin(ramc) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps));
    return norm(Math.atan2(y, x) / RAD);
  }

  /* ---------- helpers ---------- */
  const signOf = (l) => Math.floor(norm(l) / 30);
  const nakOf = (l) => Math.floor(norm(l) / NAK_LEN);
  const padaOf = (l) => Math.floor((norm(l) % NAK_LEN) / (NAK_LEN / 4)) + 1;
  function dms(l) { const d = norm(l) % 30; const m = (d % 1) * 60; return `${Math.floor(d)}°${String(Math.floor(m)).padStart(2,'0')}′`; }
  function dignity(p, sign) {
    if (p === 'Ra' || p === 'Ke') return '';
    if (EXALT[p] === sign) return 'Exalted';
    if ((EXALT[p] + 6) % 12 === sign) return 'Debilitated';
    if (OWN[p].includes(sign)) return 'Own sign';
    return '';
  }
  const navamsaSign = (l) => { const s = signOf(l); const n = Math.floor((norm(l) % 30) / (30 / 9)); const start = [0,9,6,3][s % 4]; return (start + n) % 12; };

  /* ---------- panchang ---------- */
  const elong = (t) => norm(tropLon('Mo', t) - tropLon('Su', t));
  const moonSid = (t) => sidLon('Mo', t);
  const sumSid = (t) => norm(sidLon('Mo', t) + sidLon('Su', t));
  function findEnd(valFn, unit, count, t0) { // time when floor(val/unit) changes
    const idx = (t) => Math.floor(valFn(t) / unit) % count;
    const i0 = idx(t0); let lo = t0.date.getTime(), step = 20 * 60000, hi = lo;
    for (let k = 0; k < 200; k++) { hi = lo + step; if (idx(A.MakeTime(new Date(hi))) !== i0) break; lo = hi; }
    for (let k = 0; k < 28; k++) { const mid = (lo + hi) / 2; if (idx(A.MakeTime(new Date(mid))) === i0) lo = mid; else hi = mid; }
    return hi;
  }
  function elementsAt(t) {
    const e = elong(t), ti = Math.floor(e / 12); // 0..29
    const kar = Math.floor(e / 6); // 0..59
    const karana = kar === 0 ? 'Kimstughna' : kar >= 57 ? ['Shakuni','Chatushpada','Naga'][kar - 57] : KARANA_CYC[(kar - 1) % 7];
    const ml = moonSid(t), yg = Math.floor(sumSid(t) / NAK_LEN);
    return {
      tithiNo: ti + 1, paksha: ti < 15 ? 'Shukla' : 'Krishna',
      tithi: ti === 14 ? 'Purnima' : ti === 29 ? 'Amavasya' : TITHI[ti % 15],
      tithiTe: ti === 14 ? 'పౌర్ణమి' : ti === 29 ? 'అమావాస్య' : TITHI_TE[ti % 15], pakshaTe: ti < 15 ? 'శుక్ల' : 'కృష్ణ',
      karana, nakshatra: NAK[nakOf(ml)], nakshatraTe: NAK_TE[nakOf(ml)], pada: padaOf(ml), yoga: YOGA[yg % 27],
      tithiEnd: findEnd(elong, 12, 30, t), nakEnd: findEnd(moonSid, NAK_LEN, 27, t), yogaEnd: findEnd(sumSid, NAK_LEN, 27, t), karanaEnd: findEnd(elong, 6, 60, t)
    };
  }
  function lunarMonth(utcMs) {
    const t = A.MakeTime(new Date(utcMs));
    let q = A.SearchMoonPhase(0, new Date(utcMs - 31 * DAY), 35), last = null;
    while (q && q.date.getTime() <= utcMs) { last = q; q = A.SearchMoonPhase(0, new Date(q.date.getTime() + 2 * DAY), 35); }
    const masaIdx = (signOf(sidLon('Su', last)) + 1) % 12;
    // Adhika (extra) month: no solar ingress between this new moon and the next one (q)
    const adhika = signOf(sidLon('Su', q)) === signOf(sidLon('Su', last));
    const g = t.date; let shaka = g.getUTCFullYear() - 78;
    if (masaIdx >= 10 && g.getUTCMonth() <= 3) shaka -= 1;
    return { adhika, masa: MASA[masaIdx], masaTe: (adhika ? 'అధిక ' : '') + MASA_TE[masaIdx], samvatsara: SAMVATSARA[(shaka + 11) % 60], shaka };
  }
  function riseSet(body, obs, dir, start, mode) {
    return (mode === 'centre' && body === 'Sun') ? A.SearchAltitude('Sun', obs, dir, start, 1, 0) : A.SearchRiseSet(body, obs, dir, start, 1);
  }
  // sunMode: 'limb' = upper limb + refraction (Drik/AstroSage convention, default); 'centre' = disc centre at horizon (Prokerala convention)
  function panchang({ y, m, d, lat, lon, tz, sunMode }) {
    const obs = new A.Observer(lat, lon, 0);
    const dayStart = localToUtcMs(y, m, d, 0, 0, tz);
    const sr = riseSet('Sun', obs, +1, new Date(dayStart), sunMode);
    if (!sr) throw new Error('The sun does not rise at this place on this date (polar region).');
    const ss = riseSet('Sun', obs, -1, sr.date, sunMode);
    if (!ss) throw new Error('The sun does not set at this place on this date (polar region).');
    const nextSr = riseSet('Sun', obs, +1, new Date(ss.date.getTime() + 600000), sunMode);
    if (!nextSr) throw new Error('The sun does not rise again within a day at this place (polar region).');
    const mr = A.SearchRiseSet('Moon', obs, +1, new Date(dayStart), 1), ms = A.SearchRiseSet('Moon', obs, -1, new Date(dayStart), 1);
    const t = A.MakeTime(sr.date);
    const el = elementsAt(t);
    const wd = new Date(dayStart + 12 * 3600000 + tzOffsetMs(tz, dayStart)).getUTCDay();
    const dayLen = (ss.date - sr.date) / 8, s = sr.date.getTime();
    const part = (n) => [s + (n - 1) * dayLen, s + n * dayLen];
    const rahuPart = [8,2,7,5,6,4,3][wd]; // Sun..Sat
    const yamaPart = [5,4,3,2,1,7,6][wd];
    const gulikaPart = [7,6,5,4,3,2,1][wd];
    const night = (nextSr.date - ss.date) / 8, bs = ss.date.getTime();
    const f = (r) => [fmtLocal(r[0], tz), fmtLocal(r[1], tz)];
    const CH = { Udveg:'Inauspicious', Char:'Neutral (good for travel)', Labh:'Auspicious', Amrit:'Very auspicious', Kaal:'Inauspicious', Shubh:'Auspicious', Rog:'Inauspicious' };
    const CD = [['Udveg','Char','Labh','Amrit','Kaal','Shubh','Rog','Udveg'],['Amrit','Kaal','Shubh','Rog','Udveg','Char','Labh','Amrit'],['Rog','Udveg','Char','Labh','Amrit','Kaal','Shubh','Rog'],['Labh','Amrit','Kaal','Shubh','Rog','Udveg','Char','Labh'],['Shubh','Rog','Udveg','Char','Labh','Amrit','Kaal','Shubh'],['Char','Labh','Amrit','Kaal','Shubh','Rog','Udveg','Char'],['Kaal','Shubh','Rog','Udveg','Char','Labh','Amrit','Kaal']];
    const CN = [['Shubh','Amrit','Char','Rog','Kaal','Labh','Udveg','Shubh'],['Char','Rog','Kaal','Labh','Udveg','Shubh','Amrit','Char'],['Kaal','Labh','Udveg','Shubh','Amrit','Char','Rog','Kaal'],['Udveg','Shubh','Amrit','Char','Rog','Kaal','Labh','Udveg'],['Amrit','Char','Rog','Kaal','Labh','Udveg','Shubh','Amrit'],['Rog','Kaal','Labh','Udveg','Shubh','Amrit','Char','Rog'],['Labh','Udveg','Shubh','Amrit','Char','Rog','Kaal','Labh']];
    const choghadiya = (names, st, len) => names.map((n, i) => ({ name: n, nature: CH[n], from: fmtLocal(st + i * len, tz), to: fmtLocal(st + (i + 1) * len, tz) }));
    const solarSign = signOf(sidLon('Su', t));
    const nak = elementsAt(t);
    return Object.assign({
      vara: VARA[wd], varaTe: VARA_TE[wd],
      sunrise: fmtLocal(sr.date.getTime(), tz), sunset: fmtLocal(ss.date.getTime(), tz),
      moonrise: mr ? fmtLocal(mr.date.getTime(), tz) : '—', moonset: ms ? fmtLocal(ms.date.getTime(), tz) : '—',
      sunSign: RASHI[solarSign], moonSign: RASHI[signOf(moonSid(t))], moonSignTe: RASHI_TE[signOf(moonSid(t))],
      tithiEndStr: fmtLocal(el.tithiEnd, tz, true), nakEndStr: fmtLocal(el.nakEnd, tz, true), yogaEndStr: fmtLocal(el.yogaEnd, tz, true), karanaEndStr: fmtLocal(el.karanaEnd, tz, true),
      rahuKalam: f(part(rahuPart)), yamagandam: f(part(yamaPart)), gulika: f(part(gulikaPart)),
      abhijit: f([s + 4 * dayLen + 0 * dayLen - dayLen * 0.5 * 0 - (dayLen * 8 / 15) / 2 + dayLen * 0, 0].map((v, i) => i === 0 ? (s + 4 * dayLen) - (dayLen * 8 / 15) / 2 * 1 : (s + 4 * dayLen) + (dayLen * 8 / 15) / 2)),
      brahmaMuhurta: f([s - 96 * 60000, s - 48 * 60000]),
      choghadiyaDay: choghadiya(CD[wd], s, dayLen), choghadiyaNight: choghadiya(CN[wd], bs, night),
      sunMode: sunMode || 'limb', dayLengthH: ((ss.date - sr.date) / 3600000).toFixed(2)
    }, el, lunarMonth(sr.date.getTime()));
  }

  /* ---------- dasha ---------- */
  function dashaTimeline(moonL, birthMs) {
    const n = nakOf(moonL), frac = (norm(moonL) % NAK_LEN) / NAK_LEN;
    const lord0 = DASHA_ORDER[n % 9];
    let start = birthMs - DASHA_YRS[lord0] * frac * YEAR_MS;
    const out = [];
    for (let i = 0; i < 9; i++) {
      const lord = DASHA_ORDER[(DASHA_ORDER.indexOf(lord0) + i) % 9];
      const end = start + DASHA_YRS[lord] * YEAR_MS;
      const ads = []; let as = start;
      for (let j = 0; j < 9; j++) {
        const al = DASHA_ORDER[(DASHA_ORDER.indexOf(lord) + j) % 9];
        const ae = as + DASHA_YRS[lord] * DASHA_YRS[al] / 120 * YEAR_MS;
        ads.push({ lord: al, start: as, end: ae }); as = ae;
      }
      out.push({ lord, start, end, ads }); start = end;
    }
    return out;
  }

  /* ---------- kundali ---------- */
  function kundali({ y, m, d, h, mi, lat, lon, tz, name }) {
    const utc = localToUtcMs(y, m, d, h, mi, tz), t = A.MakeTime(new Date(utc));
    const ay = ayanamsa(t);
    const lagnaL = norm(ascendant(t, lat, lon) - ayanTrue(t)), lagna = signOf(lagnaL);
    const planets = {};
    PLANETS.forEach((p) => {
      const l = sidLon(p, t), s = signOf(l);
      planets[p] = { id: p, name: PNAME[p], nameTe: PNAME_TE[p], lon: l, sign: s, signName: RASHI[s], signTe: RASHI_TE[s], deg: dms(l), house: ((s - lagna + 12) % 12) + 1,
        nak: NAK[nakOf(l)], nakTe: NAK_TE[nakOf(l)], pada: padaOf(l), retro: isRetro(p, t), dignity: dignity(p, s), navamsa: navamsaSign(l), lord: SIGN_LORD[s] };
    });
    const sunL = planets.Su.lon;
    ['Mo','Ma','Me','Ju','Ve','Sa'].forEach((p) => { // combustion
      const lim = { Mo:12, Ma:17, Me:13, Ju:11, Ve:9, Sa:15 }[p];
      planets[p].combust = Math.abs(diff180(planets[p].lon - sunL)) < lim;
    });
    const houses = []; for (let i = 0; i < 12; i++) { const s = (lagna + i) % 12; houses.push({ no: i + 1, sign: s, signName: RASHI[s], lord: SIGN_LORD[s], planets: PLANETS.filter(p => planets[p].sign === s) }); }
    const dasha = dashaTimeline(planets.Mo.lon, utc);
    const k = { input: { y, m, d, h, mi, lat, lon, tz, name }, utc, ayanamsa: ay, lagna: { lon: lagnaL, sign: lagna, signName: RASHI[lagna], signTe: RASHI_TE[lagna], deg: dms(lagnaL), nak: NAK[nakOf(lagnaL)], pada: padaOf(lagnaL), navamsa: navamsaSign(lagnaL) },
      planets, houses, dasha, moonSign: planets.Mo.sign, birthPanchang: elementsAt(t) };
    k.dashaNow = currentDasha(k, Date.now());
    k.yogas = detectYogas(k);
    k.mangal = mangalDosha(k);
    k.sadeSati = sadeSati(k, Date.now());
    return k;
  }
  function currentDasha(k, nowMs) {
    const md = k.dasha.find(x => nowMs >= x.start && nowMs < x.end); if (!md) return null;
    const ad = md.ads.find(x => nowMs >= x.start && nowMs < x.end);
    return { md, ad };
  }
  function sadeSati(k, nowMs) {
    const sat = signOf(sidLon('Sa', A.MakeTime(new Date(nowMs)))), rel = (sat - k.moonSign + 12) % 12;
    return { active: [11, 0, 1].includes(rel), phase: rel === 11 ? 'Rising (12th from Moon)' : rel === 0 ? 'Peak (over Moon)' : rel === 1 ? 'Setting (2nd from Moon)' : null, saturnSign: RASHI[sat],
      ashtama: rel === 7, kantaka: [3].includes(rel) };
  }
  function mangalDosha(k) {
    const from = (ref) => ((k.planets.Ma.sign - ref + 12) % 12) + 1;
    const bad = [1, 2, 4, 7, 8, 12];
    const l = bad.includes(from(k.lagna.sign)), mo = bad.includes(from(k.moonSign));
    const cancel = k.planets.Ma.dignity === 'Own sign' || k.planets.Ma.dignity === 'Exalted';
    return { fromLagna: l, fromMoon: mo, present: l || mo, mitigated: (l || mo) && cancel, houseFromLagna: from(k.lagna.sign) };
  }
  const houseFrom = (a, b) => ((b - a + 12) % 12) + 1;
  function detectYogas(k) {
    const P = k.planets, y = [], H = (p) => P[p].house;
    const kendraFromMoon = houseFrom(P.Mo.sign, P.Ju.sign);
    if ([1, 4, 7, 10].includes(kendraFromMoon)) y.push({ name: 'Gajakesari Yoga', te: 'గజకేసరి యోగం', effect: 'Jupiter in a kendra from Moon: reputation, wisdom, lasting respect.' });
    if (P.Su.sign === P.Me.sign) y.push({ name: 'Budhaditya Yoga', te: 'బుధాదిత్య యోగం', effect: 'Sun–Mercury conjunction: sharp intellect, skill in communication/analysis.' });
    const mm = { Ma:['Ruchaka',[0,7,9]], Me:['Bhadra',[2,5]], Ju:['Hamsa',[8,11,3]], Ve:['Malavya',[1,6,11]], Sa:['Shasha',[9,10,6]] };
    Object.keys(mm).forEach(p => { if ([1,4,7,10].includes(H(p)) && (mm[p][1].includes(P[p].sign))) y.push({ name: mm[p][0] + ' Yoga (Pancha Mahapurusha)', te: '', effect: `${PNAME[p]} strong in a kendra: marked success and distinction in its domain.` }); });
    if (houseFrom(P.Mo.sign, P.Ma.sign) === 1 || P.Mo.sign === P.Ma.sign) y.push({ name: 'Chandra–Mangala Yoga', te: '', effect: 'Moon–Mars together: drive for wealth, enterprise.' });
    const second = (P.Mo.sign + 1) % 12, twelfth = (P.Mo.sign + 11) % 12;
    const around = ['Ma','Me','Ju','Ve','Sa'].some(p => P[p].sign === second || P[p].sign === twelfth);
    const withMoon = ['Ma','Me','Ju','Ve','Sa'].some(p => P[p].sign === P.Mo.sign);
    if (!around && !withMoon && ![1,4,7,10].some(h => ['Ma','Me','Ju','Ve','Sa'].some(p => houseFrom(P.Mo.sign, P[p].sign) === h))) y.push({ name: 'Kemadruma Yoga', te: '', effect: 'Moon isolated: periods of loneliness/insecurity; classical cancellations exist.', adverse: true });
    const L = (h) => k.houses[h - 1].lord, kend = [1,4,7,10], tri = [1,5,9];
    kend.forEach(kh => tri.forEach(th => { if (kh !== th && L(kh) !== L(th) && P[L(kh)].sign === P[L(th)].sign) { const nm = `Raja Yoga (${L(kh)} + ${L(th)} lords of ${kh}/${th})`; if (!y.find(z => z.name === nm)) y.push({ name: nm, te: 'రాజయోగం', effect: 'Kendra lord and trikona lord conjunct: rise in status and authority, strongest in their dashas.' }); } }));
    if (P.Ma.dignity === 'Debilitated' || P.Su.dignity === 'Debilitated') {/* neecha bhanga check omitted */}
    [6, 8, 12].forEach(h => { const lord = L(h); if ([6,8,12].includes(H(lord)) && lord !== L(1)) y.push({ name: `Viparita Raja Yoga (${h}th lord in dusthana)`, te: '', effect: 'Gains after setbacks; reversal of difficulties.' }); });
    return y;
  }

  /* ---------- interpretation (transparent, rule-based) ---------- */
  const BEN = ['Ju','Ve','Me','Mo'], MAL = ['Sa','Ma','Su','Ra','Ke'];
  function aspects(k, p, h) { // does planet p aspect house h?
    const hp = k.planets[p].house, c = ((h - hp + 12) % 12) + 1, set = { Ma:[4,7,8], Ju:[5,7,9], Sa:[3,7,10], Ra:[5,7,9], Ke:[5,7,9] }[p] || [7];
    return c !== 1 && set.includes(c);
  }
  function strength(k, p) {
    const P = k.planets[p]; let s = 0, why = [];
    if (P.dignity === 'Exalted') { s += 2; why.push(`${PNAME[p]} exalted`); }
    else if (P.dignity === 'Own sign') { s += 2; why.push(`${PNAME[p]} in own sign`); }
    else if (P.dignity === 'Debilitated') { s -= 2; why.push(`${PNAME[p]} debilitated`); }
    if ([1,4,7,10,5,9].includes(P.house)) { s += 1; why.push(`${PNAME[p]} in house ${P.house} (kendra/trikona)`); }
    if ([6,8,12].includes(P.house)) { s -= 1; why.push(`${PNAME[p]} in dusthana (house ${P.house})`); }
    if (P.combust) { s -= 1; why.push(`${PNAME[p]} combust`); }
    return { s, why };
  }
  function houseAnalysis(k, h) {
    const lord = k.houses[h - 1].lord, occ = k.houses[h - 1].planets, st = strength(k, lord);
    let score = st.s, why = [`House ${h} is ${k.houses[h-1].signName}, lord ${PNAME[lord]} sits in house ${k.planets[lord].house}`, ...st.why];
    occ.forEach(p => { if (BEN.includes(p)) { score += 1; why.push(`${PNAME[p]} (benefic) occupies house ${h}`); } else { score -= 1; why.push(`${PNAME[p]} (malefic) occupies house ${h}`); } });
    ['Ju','Ve'].forEach(p => { if (!occ.includes(p) && aspects(k, p, h)) { score += 1; why.push(`${PNAME[p]} aspects house ${h}`); } });
    ['Sa','Ma'].forEach(p => { if (!occ.includes(p) && aspects(k, p, h)) { score -= 1; why.push(`${PNAME[p]} aspects house ${h}`); } });
    return { lord, score, why };
  }
  const label = (s) => s >= 4 ? 'Very strong' : s >= 2 ? 'Strong' : s >= 0 ? 'Moderate' : s >= -2 ? 'Needs effort / delays likely' : 'Challenging — remedies & guidance advised';
  const FIELDS = { Su:'government, administration, leadership, medicine', Mo:'public dealing, hospitality, food, nursing, travel', Ma:'engineering, defence/police, surgery, real-estate, sports', Me:'business, accounts, IT, writing, teaching, trade', Ju:'teaching, law, finance, counselling, temple/priestly service', Ve:'arts, music, media, fashion, luxury, hospitality', Sa:'service, industry, construction, oil/mining, agriculture, long-term institutions', Ra:'technology, foreign links, research, unconventional work', Ke:'spirituality, research, healing, occult sciences' };
  function windows(k, sig, fromAge, toAge) {
    const birth = k.utc, out = [];
    k.dasha.forEach(md => md.ads.forEach(ad => {
      const a1 = (ad.start - birth) / YEAR_MS, a2 = (ad.end - birth) / YEAR_MS;
      if (a2 < fromAge || a1 > toAge) return;
      const both = sig.includes(md.lord) && sig.includes(ad.lord);
      if (both) out.push({ md: md.lord, ad: ad.lord, from: Math.max(a1, fromAge), to: Math.min(a2, toAge), start: ad.start, end: ad.end });
    }));
    return out;
  }
  function interpret(k) {
    const P = k.planets, res = {};
    // CAREER
    const c = houseAnalysis(k, 10), l10 = c.lord; let cs = c.score; const cw = c.why.slice();
    const sunSat = ['Su','Sa'].filter(p => P[p].house === 10 || aspects(k, p, 10));
    const fields = [FIELDS[l10]]; if (k.houses[9].planets.length) k.houses[9].planets.forEach(p => fields.push(FIELDS[p]));
    res.career = { score: cs, rating: label(cs), why: cw, summary: `Career indications centre on ${PNAME[l10]} (10th lord). Natural fields: ${[...new Set(fields)].join('; ')}.`, current: k.dashaNow ? `Running ${PNAME[k.dashaNow.md.lord]}–${PNAME[k.dashaNow.ad.lord]} period.` : '' };
    // MARRIAGE
    const m = houseAnalysis(k, 7), ven = strength(k, 'Ve'), jup = strength(k, 'Ju');
    let ms = m.score + (ven.s > 0 ? 1 : ven.s < 0 ? -1 : 0); const mw = m.why.concat(ven.why);
    if (k.mangal.present && !k.mangal.mitigated) { ms -= 1; mw.push(`Mangal dosha present (Mars in house ${k.mangal.houseFromLagna} from Lagna) — check partner's chart`); }
    const sig7 = [m.lord, 'Ve', 'Ju', ...k.houses[6].planets, k.houses[1].lord];
    const mwin = windows(k, sig7, 20, 38);
    res.marriage = { score: ms, rating: label(ms), why: mw, summary: `7th house is ${k.houses[6].signName}; its lord ${PNAME[m.lord]} is in house ${P[m.lord].house}. Partner tends to show ${PNAME[m.lord]}-like traits; Venus is the natural significator.`, windows: mwin.slice(0, 4), note: 'Windows list Mahadasha+Antardasha both ruled by marriage significators between ages 20–38. Transit confirmation (Jupiter/Saturn on 7th) still needs to be checked.' };
    // CHILDREN
    const ch = houseAnalysis(k, 5); let chs = ch.score + (jup.s > 0 ? 1 : jup.s < 0 ? -1 : 0); const chw = ch.why.concat(jup.why);
    const range = chs >= 4 ? '2–3 (supportive)' : chs >= 2 ? '2 (likely)' : chs >= 0 ? '1–2 (possible, with some delay)' : chs >= -2 ? '0–1 (delay / medical-support likely)' : 'Difficult — consult an astrologer for Santana remedies';
    res.children = { score: chs, rating: label(chs), why: chw, summary: `5th house is ${k.houses[4].signName}; 5th lord ${PNAME[ch.lord]} in house ${P[ch.lord].house}; Jupiter (karaka) in house ${P.Ju.house}.`, countHint: range, windows: windows(k, [ch.lord, 'Ju', ...k.houses[4].planets], 24, 42).slice(0, 4), note: 'Number of children is an indicative classical range only, not a certainty.' };
    // WEALTH
    const w2 = houseAnalysis(k, 2), w11 = houseAnalysis(k, 11), ws = Math.round((w2.score + w11.score) / 2);
    res.wealth = { score: ws, rating: label(ws), why: [...w2.why, ...w11.why], summary: `Wealth houses: 2nd (${k.houses[1].signName}, lord ${PNAME[w2.lord]}) and 11th (${k.houses[10].signName}, lord ${PNAME[w11.lord]}).` };
    return res;
  }

  const tithiAt = (ms) => Math.floor(elong(A.MakeTime(new Date(ms))) / 12);
  const nakAt = (ms) => nakOf(moonSid(A.MakeTime(new Date(ms))));
  return { navamsaSign, ayanTrue, tropLon, ascendant, tithiAt, nakAt, lunarMonth, riseSet, TITHI, TITHI_TE, kundali, panchang, interpret, localToUtcMs, tzOffsetMs, fmtLocal, ayanamsa, sidLon, elementsAt, dashaTimeline, norm, signOf, nakOf, RASHI, RASHI_TE, MASA, MASA_TE, NAK, NAK_TE, PNAME, PNAME_TE, PLANETS, SIGN_LORD, VARA, YEAR_MS, A };
});
