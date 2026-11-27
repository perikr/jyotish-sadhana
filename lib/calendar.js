/* Festival + month calendar built on the panchang engine. Rules are simplified drik-style (see README). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./vedic.js'));
  else factory(root.Vedic);
})(typeof self !== 'undefined' ? self : this, function (V) {
  const A = V.A, DAY = 86400000;
  // tithi index 0..29; time-of-day rule where the festival tithi must prevail
  const FEST = [
    { n: 'Ugadi (Telugu New Year)', te: 'ఉగాది', masa: 'Chaitra', tithi: 0, at: ['sunrise', 'midday'] },
    { n: 'Sri Rama Navami', te: 'శ్రీరామ నవమి', masa: 'Chaitra', tithi: 8, at: ['midday', 'sunrise'] },
    { n: 'Krishna Janmashtami', te: 'కృష్ణాష్టమి', masa: 'Shravana', tithi: 22, at: 'midnight' },
    { n: 'Vinayaka Chavithi', te: 'వినాయక చవితి', masa: 'Bhadrapada', tithi: 3, at: ['midday', 'sunrise'] },
    { n: 'Vijayadashami (Dasara)', te: 'విజయదశమి', masa: 'Ashwayuja', tithi: 9, at: ['afternoon', 'sunrise'] },
    { n: 'Deepavali (Amavasya)', te: 'దీపావళి', masa: 'Ashwayuja', tithi: 29, at: 'pradosha' },
    { n: 'Karthika Pournami', te: 'కార్తీక పౌర్ణమి', masa: 'Kartika', tithi: 14, at: ['pradosha', 'sunrise'] },
    { n: 'Maha Shivaratri', te: 'మహాశివరాత్రి', masa: 'Magha', tithi: 28, at: 'midnight' }
  ];
  function dayTimes(y, m, d, loc) {
    if (Math.abs(loc.lat) > 65) throw new Error('Month view is not available above 65 degrees latitude.');
    const obs = new A.Observer(loc.lat, loc.lon, 0), start = V.localToUtcMs(y, m, d, 0, 0, loc.tz);
    const sr = V.riseSet('Sun', obs, +1, new Date(start), loc.sunMode), ss = V.riseSet('Sun', obs, -1, sr.date, loc.sunMode);
    const a = sr.date.getTime(), b = ss.date.getTime(), len = b - a;
    return { sunrise: a, sunset: b, midday: a + len / 2, afternoon: a + len * 0.7, pradosha: b + 72 * 60000, midnight: b + (24 * 3600000 - len) / 2 };
  }
  function festivalsForYear(year, loc) {
    const out = [];
    // Collect every candidate day with a rank (0 = primary time-of-day rule), then keep the best one per lunar month.
    const cand = [];
    for (let i = 0; i < 366; i++) {
      const dt = new Date(Date.UTC(year, 0, 1 + i)); if (dt.getUTCFullYear() !== year) break;
      const y = dt.getUTCFullYear(), m = dt.getUTCMonth() + 1, d = dt.getUTCDate(), T = dayTimes(y, m, d, loc);
      FEST.forEach(f => {
        const tries = [].concat(f.at).flatMap((k, r) => k === 'midnight' ? [[T.midnight, r], [T.midnight - 24 * 60000, r + 1], [T.midnight + 24 * 60000, r + 1]] : [[T[k], r]]);
        const hit = tries.find(([t]) => V.tithiAt(t) === f.tithi);
        if (!hit) return;
        const lm = V.lunarMonth(hit[0]);
        if (lm.masa !== f.masa || lm.adhika) return; // festivals are not observed in the extra (adhika) month
        cand.push({ f, rank: hit[1], ms: T.sunrise, date: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}` });
      });
    }
    FEST.forEach(f => {
      const c = cand.filter(x => x.f === f).sort((p, q) => p.rank - q.rank || p.ms - q.ms)[0];
      if (c) out.push({ n: f.n, te: f.te, year, ms: c.ms, date: c.date });
    });
    // Sankrantis (sidereal Sun enters a sign)
    for (let s = 0; s < 12; s++) {
      const target = s * 30; let lo = Date.UTC(year, 0, 1), hi = Date.UTC(year + 1, 0, 1), found = null;
      for (let t = lo; t < hi; t += 5 * DAY) {
        const a = V.sidLon('Su', A.MakeTime(new Date(t))), b = V.sidLon('Su', A.MakeTime(new Date(t + 5 * DAY)));
        if (((a < target) && (b >= target)) || (s === 0 && a > 350 && b < 10)) {
          let l = t, h = t + 5 * DAY; for (let k = 0; k < 24; k++) { const mid = (l + h) / 2, v = V.sidLon('Su', A.MakeTime(new Date(mid))); if ((v < target && !(s === 0 && v > 350) ) || (s === 0 && v > 350)) l = mid; else h = mid; }
          found = h; break;
        }
      }
      if (found) out.push({ n: `${V.RASHI[s]} Sankranti${s === 9 ? ' (Makara Sankranti)' : ''}`, te: `${V.RASHI_TE[s]} సంక్రమణం`, year, ms: found, date: V.fmtLocal(found, loc.tz, true) + ' ' + new Date(found).toLocaleString('en-GB', { timeZone: loc.tz, year: 'numeric' }).slice(6, 10) });
    }
    return out.sort((a, b) => a.ms - b.ms);
  }
  function monthGrid(year, month, loc) {
    const days = new Date(Date.UTC(year, month, 0)).getUTCDate(), fests = festivalsForYear(year, loc), rows = [];
    for (let d = 1; d <= days; d++) {
      const T = dayTimes(year, month, d, loc), ti = V.tithiAt(T.sunrise), nk = V.nakAt(T.sunrise), wd = new Date(Date.UTC(year, month - 1, d)).getUTCDay();
      const ds = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      rows.push({ d, vara: V.VARA[wd], paksha: ti < 15 ? 'Shukla' : 'Krishna', tithi: ti === 14 ? 'Purnima' : ti === 29 ? 'Amavasya' : V.TITHI[ti % 15], tithiTe: ti === 14 ? 'పౌర్ణమి' : ti === 29 ? 'అమావాస్య' : V.TITHI_TE[ti % 15], nak: V.NAK[nk], nakTe: V.NAK_TE[nk],
        ekadashi: ti === 10 || ti === 25, pournami: ti === 14, amavasya: ti === 29, fest: fests.filter(f => f.date === ds).map(f => f.te + ' · ' + f.n) });
    }
    return rows;
  }
  V.festivalsForYear = festivalsForYear; V.monthGrid = monthGrid;
  return V;
});
