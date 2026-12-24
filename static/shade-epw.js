// Minimal EnergyPlus Weather (EPW) parser. Header line 1: LOCATION,city,state,country,source,WMO,lat,lon,tz,elev
// Data lines (after "DATA PERIODS"): year,month,day,hour(1-24),minute,flags,dryBulb,dewPoint,RH,pressure,extHorz,extDirNorm,horzIR,GHI,DNI,DHI,...
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.EPW = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  function parse(text) {
    const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
    const loc = (lines[0] || '').split(',');
    if (!/^LOCATION$/i.test((loc[0] || '').trim())) throw new Error('notEpw');
    const meta = { city: (loc[1] || '').trim(), state: (loc[2] || '').trim(), country: (loc[3] || '').trim(), source: (loc[4] || '').trim(),
      wmo: (loc[5] || '').trim(), lat: +loc[6], lon: +loc[7], tz: +loc[8], elev: +loc[9] };
    if (!isFinite(meta.lat) || !isFinite(meta.lon) || !isFinite(meta.tz) || Math.abs(meta.lat) > 90 || Math.abs(meta.lon) > 180) throw new Error('badHeader');
    let start = lines.findIndex(l => /^DATA PERIODS/i.test(l));
    if (start < 0) throw new Error('noData'); start++;
    const hours = []; let bad = 0;
    for (let i = start; i < lines.length; i++) {
      if (!lines[i].trim()) continue;
      const c = lines[i].split(',');
      const y = +c[0], m = +c[1], d = +c[2], h = +c[3], t = +c[6], dni = +c[14];
      if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31 && h >= 1 && h <= 24) || !isFinite(t) || !isFinite(dni)) { bad++; continue; }
      hours.push({ y, m, d, h, t: t > 90 ? null : t, dni: dni >= 9999 || dni < 0 ? 0 : dni }); // 99.9 / 9999 are EPW "missing" markers
    }
    if (hours.length < 8000) throw new Error('short:' + hours.length);
    meta.year = hours[0].y > 1900 ? hours[0].y : 2023;
    return { meta, hours, bad };
  }
  return { parse };
});
