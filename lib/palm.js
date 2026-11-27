/* Palm analysis: (1) optional MediaPipe hand landmarks -> normalised palm frame, (2) Hessian ridge line detection,
   (3) template-band classification of the four principal lines + feature extraction.
   Normalised frame: 400x400, fingers up, THUMB ON THE LEFT, wrist at bottom-centre.
   Experimental: heuristics, not a trained model. Output is meant to pre-fill answers the user confirms. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Palm = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const N = 400, K_STRONG = 3.0, K_WEAK = 1.4;
  const TEMPLATES = {
    life:  [[130, 185], [105, 215], [92, 255], [94, 295], [112, 335], [150, 370]],
    head:  [[128, 192], [170, 205], [220, 220], [270, 235], [325, 246]],
    heart: [[338, 160], [295, 150], [245, 147], [195, 150], [155, 160], [128, 175]],
    headDown: [[128, 192], [168, 214], [210, 248], [250, 288], [288, 325]],
    fate:  [[205, 372], [205, 315], [204, 255], [200, 195], [198, 150]]
  };
  const TOL = { life: 24, head: 24, headDown: 24, heart: 22, fate: 20 };
  const COLORS = { headDown: [40, 90, 230], life: [220, 40, 40], head: [40, 90, 230], heart: [220, 40, 200], fate: [30, 170, 60], marriage: [240, 160, 20] };

  /* ---------- image math ---------- */
  function kernel(sigma, order) {
    const r = Math.ceil(3 * sigma), k = new Float32Array(2 * r + 1);
    for (let i = -r; i <= r; i++) {
      const g = Math.exp(-i * i / (2 * sigma * sigma)) / (sigma * Math.sqrt(2 * Math.PI));
      k[i + r] = order === 0 ? g : order === 1 ? -i / (sigma * sigma) * g : (i * i / Math.pow(sigma, 4) - 1 / (sigma * sigma)) * g;
    }
    return k;
  }
  function convX(src, w, h, k) { const r = (k.length - 1) / 2, out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let i = -r; i <= r; i++) { const xx = Math.min(w - 1, Math.max(0, x + i)); s += src[y * w + xx] * k[i + r]; } out[y * w + x] = s; } return out; }
  function convY(src, w, h, k) { const r = (k.length - 1) / 2, out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let i = -r; i <= r; i++) { const yy = Math.min(h - 1, Math.max(0, y + i)); s += src[yy * w + x] * k[i + r]; } out[y * w + x] = s; } return out; }
  function blur(src, w, h, s) { const k = kernel(s, 0); return convY(convX(src, w, h, k), w, h, k); }

  function ridgeMap(gray, w, h) {
    const bg = blur(gray, w, h, 22), flat = new Float32Array(w * h);
    for (let i = 0; i < flat.length; i++) flat[i] = gray[i] / (bg[i] + 1e-3);
    const out = new Float32Array(w * h);
    [1.8, 2.8, 4].forEach((s) => {
      const k0 = kernel(s, 0), k1 = kernel(s, 1), k2 = kernel(s, 2);
      const Lxx = convY(convX(flat, w, h, k2), w, h, k0), Lyy = convY(convX(flat, w, h, k0), w, h, k2), Lxy = convY(convX(flat, w, h, k1), w, h, k1);
      for (let i = 0; i < out.length; i++) {
        const a = (Lxx[i] + Lyy[i]) / 2, b = Math.sqrt(((Lxx[i] - Lyy[i]) / 2) ** 2 + Lxy[i] ** 2), l1 = a + b, l2 = a - b;
        if (l1 <= 0) continue;
        const v = s * s * l1 * Math.exp(-((l2 / l1) ** 2) / 0.5);
        if (v > out[i]) out[i] = v;
      }
    });
    return out;
  }

  /* ---------- geometry helpers ---------- */
  function distToPolyline(x, y, pl) {
    let best = 1e9;
    for (let i = 0; i < pl.length - 1; i++) {
      const [x1, y1] = pl[i], [x2, y2] = pl[i + 1], dx = x2 - x1, dy = y2 - y1, t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
      const d = Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy)); if (d < best) best = d;
    }
    return best;
  }
  function sample(pl, step) { const pts = []; for (let i = 0; i < pl.length - 1; i++) { const [x1, y1] = pl[i], [x2, y2] = pl[i + 1], L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.round(L / step)); for (let j = 0; j < n; j++) pts.push([x1 + (x2 - x1) * j / n, y1 + (y2 - y1) * j / n]); } pts.push(pl[pl.length - 1]); return pts; }
  const inPalm = (x, y) => x >= 30 && x <= 378 && y >= 118 && y <= 394;

  /* ---------- core detection on a 400x400 gray buffer (0..255) ---------- */
  function detect(gray, w, h, valid) {
    const ok = (x, y) => inPalm(x, y) && (!valid || valid[y * w + x]);
    if (w !== N || h !== N) throw new Error('detect expects a 400x400 normalised palm frame');
    const v = ridgeMap(gray, w, h);
    let n0 = 0, mu = 0, m2 = 0; const vals = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (ok(x, y)) { const q = v[y * w + x]; mu += q; m2 += q * q; n0++; vals.push(q); }
    vals.sort((a, b) => a - b);
    { // trimmed stats: ignore the strongest 3% (finger gaps, borders, the lines themselves) so thresholds track background texture
      const m = Math.floor(vals.length * 0.97); let s1 = 0, s2 = 0; for (let i = 0; i < m; i++) { s1 += vals[i]; s2 += vals[i] * vals[i]; }
      mu = s1 / m; m2 = s2 / m; n0 = 1;
    }
    const sd = Math.sqrt(Math.max(1e-12, m2 - mu * mu));
    const pc = (p) => vals[Math.min(vals.length - 1, Math.floor(vals.length * p))];
    // noise-relative thresholds (not percentiles): a featureless palm must yield (almost) nothing
    const strong = mu + K_STRONG * sd, weak = mu + K_WEAK * sd, p99 = Math.max(pc(0.995), strong) || 1;
    // hysteresis + component filtering
    const lab = new Int32Array(w * h), keep = new Uint8Array(w * h), comps = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (lab[i] || !ok(x, y) || v[i] < weak) continue;
      const stack = [i], pix = []; let hasStrong = false; lab[i] = comps.length + 1;
      while (stack.length) { const c = stack.pop(); pix.push(c); if (v[c] >= strong) hasStrong = true;
        const cx = c % w, cy = (c / w) | 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const n = ny * w + nx; if (!lab[n] && ok(nx, ny) && v[n] >= weak) { lab[n] = comps.length + 1; stack.push(n); } } }
      comps.push({ pix, hasStrong });
      let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; pix.forEach((p) => { const px = p % w, py = (p / w) | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; });
      if (hasStrong && pix.length >= 45 && Math.hypot(x1 - x0, y1 - y0) >= 30) pix.forEach((p) => (keep[p] = 1));
    }
    const result = { lines: {}, mask: keep, ridge: v, p99, ok: true };
    // assign each kept pixel to nearest template within tolerance
    const assigned = { life: [], head: [], headDown: [], heart: [], fate: [] }, fam = (n) => n.replace('Down', '');
    for (let i = 0; i < keep.length; i++) { if (!keep[i]) continue; const x = i % w, y = (i / w) | 0; let bn = null, bd = 1e9;
      for (const n in TEMPLATES) { const d = distToPolyline(x, y, TEMPLATES[n]); if (d <= TOL[n] && d < bd) { bd = d; bn = n; } }
      if (bn) assigned[bn].push(i); }
    for (const n in TEMPLATES) {
      const P = assigned[n], all = sample(TEMPLATES[n], 5);
      // ignore template points near other lines (crossings / shared origin) so they can't create or hide evidence
      const samples = all.filter((s) => Object.keys(TEMPLATES).every((o) => fam(o) === fam(n) || distToPolyline(s[0], s[1], TEMPLATES[o]) > 26)), covered = samples.map(() => false);
      if (P.length) {
        const grid = new Map(); P.forEach((i) => { const key = ((i % w) >> 3) + ',' + (((i / w) | 0) >> 3); (grid.get(key) || grid.set(key, []).get(key)).push(i); });
        samples.forEach((s, k) => { const gx = s[0] >> 3, gy = s[1] >> 3;
          for (let ax = -2; ax <= 2 && !covered[k]; ax++) for (let ay = -2; ay <= 2 && !covered[k]; ay++) { const arr = grid.get((gx + ax) + ',' + (gy + ay)); if (arr) for (const i of arr) if (Math.hypot((i % w) - s[0], ((i / w) | 0) - s[1]) <= 7) { covered[k] = true; break; } } });
      }
      const recall = covered.filter(Boolean).length / samples.length;
      let first = covered.indexOf(true), last = covered.lastIndexOf(true), gaps = 0, run = 0;
      if (first >= 0) for (let k = first; k <= last; k++) { if (!covered[k]) run++; else { if (run >= 3) gaps++; run = 0; } }
      let strength = 0; P.forEach((i) => (strength += v[i])); strength = P.length ? Math.min(1, strength / P.length / p99) : 0;
      // slope of y on x (for head / heart shape)
      let slope = 0, yrange = 0;
      if (P.length > 20) { let sx = 0, sy = 0, sxx = 0, sxy = 0, ymin = 1e9, ymax = -1e9; P.forEach((i) => { const x = i % w, y = (i / w) | 0; sx += x; sy += y; sxx += x * x; sxy += x * y; ymin = Math.min(ymin, y); ymax = Math.max(ymax, y); });
        const m = P.length, den = m * sxx - sx * sx; slope = den ? (m * sxy - sx * sy) / den : 0; yrange = ymax - ymin; }
      result.lines[n] = { recall, gaps, strength, slope, yrange, pixels: P.length, start: first >= 0 ? samples[first] : null, end: last >= 0 ? samples[last] : null };
    }
    // marriage-line zone: short components on the outer (pinky-side) edge above the heart line
    const zone = []; comps.forEach((c) => { if (c.pix.length < 14 || c.pix.length > 260) return; let sx = 0, sy = 0; c.pix.forEach((p) => { sx += p % w; sy += (p / w) | 0; }); sx /= c.pix.length; sy /= c.pix.length;
      if (sx > 318 && sx < 392 && sy > 95 && sy < 150) zone.push(c); });
    result.marriageLines = Math.min(zone.length, 4); // informational only
    // overall quality
    let mean = 0; for (let i = 0; i < gray.length; i++) mean += gray[i]; mean /= gray.length;
    result.quality = { contrast: Math.min(1, p99 / 0.08), brightness: mean };
    return result;
  }

  /* ---------- map features -> questionnaire answers ---------- */
  function toAnswers(r) {
    // Only report what was traced with real coverage; anything else is left undefined so the user answers it.
    const L = r.lines, a = {}, notes = [];
    const conf = (x) => (x.recall > 0.75 ? 'high' : x.recall > 0.4 ? 'medium' : 'low');
    if (L.life.recall >= 0.45) a.life = L.life.gaps >= 1 ? 'broken' : 'deep';
    const down = L.headDown.recall > L.head.recall + 0.1, hb = down ? L.headDown : L.head;
    if (hb.recall >= 0.62) a.head = (down || hb.slope >= 0.3) ? 'curved' : 'straight';
    if (L.heart.recall >= 0.62) a.heart = L.heart.gaps >= 1 ? 'chain' : L.heart.yrange > 28 ? 'curved' : 'straight';
    if (L.fate.recall >= 0.35) a.fate = L.fate.recall >= 0.6 ? 'clear' : 'late';
    // marriage / child lines, sun line, mounts are NOT auto-detected (unreliable) — user answers them
    for (const n of ['life', 'head', 'heart', 'fate']) { const x = n === 'head' && down ? L.headDown : L[n]; notes.push({ line: n, confidence: conf(x), coverage: Math.round(x.recall * 100), determined: a[n] !== undefined }); }
    const q = r.quality.contrast;
    return { answers: a, notes, overall: q > 0.6 ? 'good' : q > 0.3 ? 'fair' : 'poor' };
  }

  /* ---------- browser: image -> normalised frame -> detection ---------- */
  function affine(src, dst) { // solve 2x3 matrix mapping 3 src points to 3 dst points
    const [[x1, y1], [x2, y2], [x3, y3]] = src, D = x1 * (y2 - y3) - y1 * (x2 - x3) + (x2 * y3 - x3 * y2);
    const solve = (u1, u2, u3) => [(u1 * (y2 - y3) - y1 * (u2 - u3) + (u2 * y3 - u3 * y2)) / D, (x1 * (u2 - u3) - u1 * (x2 - x3) + (x2 * u3 - x3 * u2)) / D, (x1 * (y2 * u3 - y3 * u2) - y1 * (x2 * u3 - x3 * u2) + u1 * (x2 * y3 - x3 * y2)) / D];
    const X = solve(dst[0][0], dst[1][0], dst[2][0]), Y = solve(dst[0][1], dst[1][1], dst[2][1]);
    return [X[0], Y[0], X[1], Y[1], X[2], Y[2]]; // a,b,c,d,e,f for setTransform
  }
  let landmarker = null;
  async function loadLandmarker(onStatus) {
    if (landmarker) return landmarker;
    const base = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
    onStatus && onStatus('Loading hand model (first time only)…');
    const mod = await import(base + '/vision_bundle.mjs');
    const fileset = await mod.FilesetResolver.forVisionTasks(base + '/wasm');
    landmarker = await mod.HandLandmarker.createFromOptions(fileset, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', delegate: 'CPU' }, runningMode: 'IMAGE', numHands: 1 });
    return landmarker;
  }
  function toCanvasFrame(img, lm, opts) { // returns 400x400 canvas
    const c = document.createElement('canvas'); c.width = c.height = N; const ctx = c.getContext('2d');
    ctx.fillStyle = '#888'; ctx.fillRect(0, 0, N, N);
    const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height;
    if (lm) {
      const P = (i) => [lm[i].x * W, lm[i].y * H];
      const m = affine([P(0), P(5), P(17)], [[200, 372], [62, 122], [338, 150]]);
      ctx.setTransform(...m); ctx.drawImage(img, 0, 0); ctx.setTransform(1, 0, 0, 1, 0, 0);
    } else { // fallback: centre-crop square, optionally mirrored
      const s = Math.min(W, H), sx = (W - s) / 2, sy = (H - s) / 2;
      if (opts && opts.mirror) { ctx.translate(N, 0); ctx.scale(-1, 1); }
      ctx.drawImage(img, sx, sy, s, s, 0, 0, N, N); ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    // validity mask: where the source photo actually covers the frame (eroded to hide the border)
    const m = document.createElement('canvas'); m.width = m.height = N; const mc = m.getContext('2d'); mc.fillStyle = '#000'; mc.fillRect(0, 0, N, N); mc.fillStyle = '#fff';
    if (lm) { mc.setTransform(...affine([[lm[0].x * W, lm[0].y * H], [lm[5].x * W, lm[5].y * H], [lm[17].x * W, lm[17].y * H]], [[200, 372], [62, 122], [338, 150]])); mc.fillRect(0, 0, W, H); mc.setTransform(1, 0, 0, 1, 0, 0); } else mc.fillRect(0, 0, N, N);
    const md = mc.getImageData(0, 0, N, N).data, raw = new Uint8Array(N * N); for (let i = 0; i < raw.length; i++) raw[i] = md[i * 4] > 200 ? 1 : 0;
    const R = 18, tmp = new Uint8Array(N * N), valid = new Uint8Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 1; for (let i = -R; i <= R && v; i += 3) { const xx = x + i; if (xx < 0 || xx >= N || !raw[y * N + xx]) v = 0; } tmp[y * N + x] = v; }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 1; for (let i = -R; i <= R && v; i += 3) { const yy = y + i; if (yy < 0 || yy >= N || !tmp[yy * N + x]) v = 0; } valid[y * N + x] = v; }
    c.__valid = valid; c.__raw = raw;
    return c;
  }
  async function analyseImage(img, opts) {
    opts = opts || {}; let lm = null, mode = 'landmarks';
    try { const L = await loadLandmarker(opts.onStatus); opts.onStatus && opts.onStatus('Finding the hand…'); const r = L.detect(img); lm = r.landmarks && r.landmarks[0]; } catch (e) { mode = 'fallback (' + (e.message || e) + ')'; }
    if (!lm) mode = mode === 'landmarks' ? 'fallback (no hand found)' : mode;
    const canvas = toCanvasFrame(img, lm, opts), ctx = canvas.getContext('2d'), d = ctx.getImageData(0, 0, N, N).data, gray = new Float32Array(N * N);
    for (let i = 0; i < gray.length; i++) gray[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
    // fill invalid area with the mean of valid pixels so it does not create strong edges
    let sm = 0, cn = 0; for (let i = 0; i < gray.length; i++) if (canvas.__raw[i]) { sm += gray[i]; cn++; } const mean = cn ? sm / cn : 128; for (let i = 0; i < gray.length; i++) if (!canvas.__raw[i]) gray[i] = mean;
    const res = detect(gray, N, N, canvas.__valid), ans = toAnswers(res);
    // overlay
    const ov = document.createElement('canvas'); ov.width = ov.height = N; const octx = ov.getContext('2d'); octx.drawImage(canvas, 0, 0);
    const im = octx.getImageData(0, 0, N, N), px = im.data;
    for (let i = 0; i < res.mask.length; i++) { if (!res.mask[i]) continue; const x = i % N, y = (i / N) | 0; let bn = null, bd = 1e9;
      for (const n in TEMPLATES) { const dd = distToPolyline(x, y, TEMPLATES[n]); if (dd <= TOL[n] && dd < bd) { bd = dd; bn = n; } }
      const col = bn ? COLORS[bn] : [255, 255, 255]; px[i * 4] = col[0]; px[i * 4 + 1] = col[1]; px[i * 4 + 2] = col[2]; }
    octx.putImageData(im, 0, 0);
    return { mode, landmarks: !!lm, result: res, answers: ans.answers, notes: ans.notes, overall: ans.overall, frame: canvas, overlay: ov };
  }

  return { N, TEMPLATES, detect, toAnswers, analyseImage, loadLandmarker, ridgeMap, COLORS };
});
