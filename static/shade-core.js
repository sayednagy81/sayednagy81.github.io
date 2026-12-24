// Shading-device geometry & facade analysis. Pure functions (browser + Node).
// Conventions: azimuth clockwise from TRUE north; facade azimuth = azimuth of its OUTWARD normal.
//  HSA h = sunAz - facadeAz (wrapped to ±180; + = sun on the clockwise side of the facade normal)
//  VSA (profile angle) beta = atan( tan(alt) / cos(h) )   (vertical shadow angle in the plane normal to the facade)
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./solar.js'));
  else root.Shading = factory(root.SunCore);
})(typeof self !== 'undefined' ? self : this, function (Sun) {
  const R = Math.PI / 180, D = 180 / Math.PI;
  const wrap180 = a => ((a + 180) % 360 + 360) % 360 - 180;
  const norm360 = a => ((a % 360) + 360) % 360;
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const LABELS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const compass = az => LABELS[Math.round(norm360(az) / 45) % 8];

  /* ---------- plan geometry ---------- */
  function polyArea(p) { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
  function properCross(p1, p2, p3, p4) {
    const d = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const d1 = d(p3, p4, p1), d2 = d(p3, p4, p2), d3 = d(p1, p2, p3), d4 = d(p1, p2, p4);
    return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
  }
  // returns array of error codes ([] = valid)
  function validatePolygon(p) {
    const e = [];
    if (!Array.isArray(p) || p.length < 3) return ['few'];
    if (p.some(v => !isFinite(v[0]) || !isFinite(v[1]))) return ['nan'];
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-9) e.push('dup'); }
    if (Math.abs(polyArea(p)) < 1e-6) e.push('area');
    const n = p.length;
    for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (properCross(p[i], p[(i + 1) % n], p[j], p[(j + 1) % n])) { e.push('cross'); i = n; break; }
    }
    return [...new Set(e)];
  }
  function rectangle(w, d) { return [[0, 0], [w, 0], [w, d], [0, d]]; }
  // Ready-made plan shapes (plan X right, Y up). t = wing/arm thickness. circle = 48-gon (display only; facades are 8 sectors).
  function shape(mode, w, d, t) {
    switch (mode) {
      case 'rect': return rectangle(w, d);
      case 'square': return rectangle(w, w);
      case 'circle': { const p = []; for (let i = 0; i < 48; i++) { const a = 2 * Math.PI * i / 48; p.push([w / 2 + w / 2 * Math.cos(a), w / 2 + w / 2 * Math.sin(a)]); } return p; }
      case 'L': return [[0, 0], [w, 0], [w, t], [t, t], [t, d], [0, d]];
      case 'U': return [[0, 0], [w, 0], [w, d], [w - t, d], [w - t, t], [t, t], [t, d], [0, d]];
      case 'H': { const y0 = (d - t) / 2, y1 = (d + t) / 2; return [[0, 0], [t, 0], [t, y0], [w - t, y0], [w - t, 0], [w, 0], [w, d], [w - t, d], [w - t, y1], [t, y1], [t, d], [0, d]]; }
    }
    return null;
  }
  // elevation angle (deg) of an obstruction of height h at distance dist, seen from a window at height z
  function obsAngle(h, dist, z) { return (h > z && dist > 0) ? Math.atan((h - z) / dist) * D : 0; }
  // northAngle = true azimuth of the plan's +y axis (clockwise). Returns edges with outward-normal azimuth.
  function facades(poly, northAngle, minLen) {
    minLen = minLen == null ? 0.5 : minLen;
    const ccw = polyArea(poly) > 0, out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
      if (len < minLen) continue;
      const nx = ccw ? dy : -dy, ny = ccw ? -dx : dx;
      const az = norm360(Math.atan2(nx, ny) * D + northAngle);
      out.push({ index: i + 1, len, az, label: compass(az), p1: a, p2: b });
    }
    return out;
  }

  /* ---------- sun vs facade ---------- */
  function sunVsFacade(alt, az, fAz) {
    const h = wrap180(az - fAz);
    const hit = alt > 0 && Math.abs(h) < 90;
    return {
      h, hit,
      cosInc: hit ? Math.cos(alt * R) * Math.cos(h * R) : 0,
      profile: hit ? Math.atan(Math.tan(alt * R) / Math.cos(h * R)) * D : null
    };
  }
  /* device: {type:'none'|'overhang'|'fins'|'eggcrate', P, Dv, tilt}; win: {Hw, gap, S}
     overhang P (m, horizontal projection) sits `gap` above the window head, full-width.
     fins: vertical, depth Dv, spacing S (centre-to-centre = window module), tilt φ° from the facade normal (+ = clockwise).
     Fraction shaded: overhang fh=(P·tanβ − gap)/Hw ; fins fv=|Dv(sinφ − cosφ·tan h)|/S ; sunlit=(1−fh)(1−fv). */
  function fractions(sun, dev, win) {
    if (!sun.hit) return { fh: 0, fv: 0, sunlit: 0 };
    let fh = 0, fv = 0;
    const t = dev.type;
    if ((t === 'overhang' || t === 'eggcrate') && dev.P > 0) fh = clamp((dev.P * Math.tan(sun.profile * R) - win.gap) / win.Hw, 0, 1);
    if ((t === 'fins' || t === 'eggcrate') && dev.Dv > 0) {
      const ph = (dev.tilt || 0) * R;
      fv = clamp(Math.abs(dev.Dv * (Math.sin(ph) - Math.cos(ph) * Math.tan(sun.h * R))) / win.S, 0, 1);
    }
    return { fh, fv, sunlit: (1 - fh) * (1 - fv) };
  }

  /* ---------- climate ---------- */
  // hours: [{m,d,h(1-24 hour-ending, local standard time),t(dry-bulb C|null),dni(W/m2)}]
  function sunTable(hours, loc) {
    return hours.map(o => { const s = Sun.solarPosition(loc.lat, loc.lon, loc.year, o.m, o.d, o.h - 0.5, loc.tz); return { alt: s.alt, az: s.az }; });
  }
  // Meinel clear-sky direct normal irradiance (used only for MANUAL mode, no weather file)
  function clearSkyDNI(alt, doy) {
    if (alt <= 1) return 0;
    const am = 1 / (Math.sin(alt * R) + 0.50572 * Math.pow(alt + 6.07995, -1.6364));
    return 1353 * (1 + 0.033 * Math.cos(2 * Math.PI * doy / 365)) * Math.pow(0.7, Math.pow(am, 0.678));
  }
  const MDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  function manualYear(loc) {
    const hours = []; let doy = 0;
    for (let m = 1; m <= 12; m++) for (let d = 1; d <= MDAYS[m - 1]; d++) { doy++; for (let h = 1; h <= 24; h++) hours.push({ m, d, h, t: null, dni: 0, doy }); }
    const tab = sunTable(hours, loc);
    hours.forEach((o, i) => { o.dni = clearSkyDNI(tab[i].alt, o.doy); });
    return { hours, tab };
  }
  // opts: {mode:'fixed'|'adaptive'|'months', thr, occStart, occEnd, occMonths[12], overMonths[12]}
  // adaptive: ASHRAE-55-style 80% upper limit = 0.31*Tmonthly_mean + 17.8 + 3.5 (monthly mean used as proxy for running mean)
  function classify(hours, o) {
    const sum = Array(12).fill(0), cnt = Array(12).fill(0);
    for (const x of hours) if (x.t != null) { sum[x.m - 1] += x.t; cnt[x.m - 1]++; }
    const mean = sum.map((s, i) => cnt[i] ? s / cnt[i] : null);
    const thr = mean.map(m => (o.mode === 'adaptive' && m != null) ? 0.31 * m + 21.3 : o.thr);
    const flags = hours.map(x => {
      const occ = !!o.occMonths[x.m - 1] && x.h - 1 >= o.occStart && x.h <= o.occEnd;
      const over = o.mode === 'months' ? !!o.overMonths[x.m - 1] : (x.t != null && x.t > thr[x.m - 1]);
      return { occ, over };
    });
    return { flags, monthlyMean: mean, thresholds: thr };
  }
  // Direct-beam hits on one facade during occupied hours (columns for speed)
  function entriesFor(hours, tab, cls, fAz, dniMin, obs) {
    const w = [], th = [], tp = [], over = [], hh = [], pr = [], hr = [], mo = [];
    for (let i = 0; i < hours.length; i++) {
      const c = cls.flags[i]; if (!c.occ) continue;
      const s = tab[i]; if (s.alt <= 0 || s.alt < (obs || 0)) continue;
      if (hours[i].dni < dniMin) continue;
      const v = sunVsFacade(s.alt, s.az, fAz); if (!v.hit) continue;
      w.push(hours[i].dni * v.cosInc); th.push(Math.tan(v.h * R)); tp.push(Math.tan(v.profile * R));
      over.push(c.over ? 1 : 0); hh.push(v.h); pr.push(v.profile); hr.push(hours[i].h); mo.push(hours[i].m);
    }
    return { n: w.length, w, tanH: th, tanProf: tp, over, h: hh, profile: pr, hour: hr, month: mo };
  }
  function evalDevice(E, dev, win) {
    let o0 = 0, o1 = 0, c0 = 0, c1 = 0;
    const ph = (dev.tilt || 0) * R, sp = Math.sin(ph), cp = Math.cos(ph);
    const useO = (dev.type === 'overhang' || dev.type === 'eggcrate') && dev.P > 0;
    const useF = (dev.type === 'fins' || dev.type === 'eggcrate') && dev.Dv > 0;
    for (let i = 0; i < E.n; i++) {
      let fh = 0, fv = 0;
      if (useO) { fh = (dev.P * E.tanProf[i] - win.gap) / win.Hw; fh = fh < 0 ? 0 : fh > 1 ? 1 : fh; }
      if (useF) { fv = Math.abs(dev.Dv * (sp - cp * E.tanH[i])) / win.S; if (fv > 1) fv = 1; }
      const s = E.w[i] * (1 - fh) * (1 - fv);
      if (E.over[i]) { o0 += E.w[i]; o1 += s; } else { c0 += E.w[i]; c1 += s; }
    }
    return { over0: o0 / 1000, over1: o1 / 1000, cool0: c0 / 1000, cool1: c1 / 1000,
      reduction: o0 > 0 ? 1 - o1 / o0 : 0, retention: c0 > 0 ? c1 / c0 : 1 };
  }
  const TILTS = [-45, -30, -15, 0, 15, 30, 45];
  function seq(a, b, s) { const r = []; for (let x = a; x <= b + 1e-9; x += s) r.push(Math.round(x * 1000) / 1000); return r; }
  // goals {target, minRet}; caps {Pmax, Dvmax}; MIN_OVER: below this overheated-sun energy no device is required
  const MIN_OVER = 10; // kWh/m2 direct beam on the facade plane; app also requires >= 10% of the sunniest facade
  function optimize(E, win, goals, caps) {
    const base = evalDevice(E, { type: 'none' }, win);
    const res = { base, needed: base.over0 >= MIN_OVER, families: {}, curve: [] };
    const fam = { overhang: [], fins: [], eggcrate: [] };
    for (const P of seq(0.05, caps.Pmax, 0.05)) { const dev = { type: 'overhang', P, Dv: 0, tilt: 0 }; const m = evalDevice(E, dev, win); fam.overhang.push({ dev, m, cost: P }); }
    for (const Dv of seq(0.05, caps.Dvmax, 0.05)) for (const tilt of TILTS) { const dev = { type: 'fins', P: 0, Dv, tilt }; fam.fins.push({ dev, m: evalDevice(E, dev, win), cost: Dv }); }
    for (const P of seq(0.1, caps.Pmax, 0.1)) for (const Dv of seq(0.1, caps.Dvmax, 0.1)) for (const tilt of TILTS) {
      const dev = { type: 'eggcrate', P, Dv, tilt }; fam.eggcrate.push({ dev, m: evalDevice(E, dev, win), cost: P + Dv });
    }
    for (const k in fam) {
      const list = fam[k], ok = list.filter(c => c.m.retention >= goals.minRet);
      const feas = ok.filter(c => c.m.reduction >= goals.target).sort((a, b) => a.cost - b.cost || b.m.retention - a.m.retention);
      let best = feas[0], met = !!best;
      if (!best) best = ok.slice().sort((a, b) => b.m.reduction - a.m.reduction || a.cost - b.cost)[0] || list[0];
      res.families[k] = { best, met };
    }
    res.curve = fam.overhang.map(c => ({ P: c.dev.P, reduction: c.m.reduction, retention: c.m.retention }));
    const feasF = Object.keys(res.families).filter(k => res.families[k].met);
    let pick;
    if (feasF.length) pick = feasF.sort((a, b) => res.families[a].best.cost - res.families[b].best.cost)[0];
    else pick = Object.keys(res.families).sort((a, b) => res.families[b].best.m.reduction - res.families[a].best.m.reduction)[0];
    res.pick = pick; res.chosen = res.families[pick];
    return res;
  }
  // energy-weighted median of a [value, weight] list
  function wMedian(a) { if (!a.length) return null; a.sort((x, y) => x[0] - y[0]); const tot = a.reduce((s, p) => s + p[1], 0); let acc = 0; for (const p of a) { acc += p[1]; if (acc >= tot / 2) return p[0]; } return a[a.length - 1][0]; }
  // typical (energy-weighted median) profile angle / HSA of overheated and of cool-period direct beam on a facade
  function typicalAngles(E) {
    const op = [], cp = [], oh = [], ch = [];
    for (let i = 0; i < E.n; i++) { (E.over[i] ? op : cp).push([E.profile[i], E.w[i]]); (E.over[i] ? oh : ch).push([E.h[i], E.w[i]]); }
    return { overProfile: wMedian(op), coolProfile: wMedian(cp), overH: wMedian(oh), coolH: wMedian(ch) };
  }
  // side extension of an overhang: P*tan(HSA that covers 90% of the overheated beam ENERGY), capped at 60 deg
  function sideExtension(E, P) {
    const a = []; let tot = 0;
    for (let i = 0; i < E.n; i++) if (E.over[i]) { a.push([Math.abs(E.h[i]), E.w[i]]); tot += E.w[i]; }
    if (!a.length || tot <= 0) return 0; a.sort((x, y) => x[0] - y[0]);
    let acc = 0, ang = a[a.length - 1][0];
    for (const [h, w] of a) { acc += w; if (acc >= 0.9 * tot) { ang = h; break; } }
    return P * Math.tan(Math.min(60, ang) * R);
  }
  return { wrap180, norm360, compass, polyArea, validatePolygon, rectangle, shape, obsAngle, facades, sunVsFacade, fractions,
    sunTable, clearSkyDNI, manualYear, classify, entriesFor, evalDevice, optimize, sideExtension, typicalAngles, TILTS, MIN_OVER };
});
