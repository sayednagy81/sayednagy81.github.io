# Shading Device Designer — integration notes (NOT yet applied to any repository)

Folder: `shading-devices/`  → publish at `/tools/shading-devices/` (all links relative).
Files: index.html, app.js, shading.js, epw.js, solar.js  (+ tests/ — optional, do not need to be published)

## Apply
1. Copy the folder next to `sun-path/` in the published `tools` root.
2. Add a homepage card pointing to `shading-devices/` (copy an existing card's markup).
3. Replace the `:root` colour tokens in index.html with the site's shared stylesheet; check the "← All tools" link.
4. Nothing existing is modified.

## Tests (no dependencies)
- `node tests/run.js`  — 178 checks: solar core vs NREL SPA (63 cases), plan geometry/shapes, closed-form shading vs independent
  ray-casting (400 random geometries, max error 0.9%), EPW parser, optimisation behaviour, obstructions/floors.
- `node tests/e2e.playwright.js` — browser test (desktop + mobile, EN/AR/RTL, validation, shapes, floors, report, no console errors).
- tests/synthetic_cairo.epw is a SYNTHETIC fixture (clear-sky model), NOT measured weather.

## Honest status
- Verified: sun position, shading geometry, parser, UI behaviour.
- Verified on REAL data: Cairo Intl AP TMYx 2009-2023 and Aswan Intl AP TMYx 2007-2021 (Climate.OneBuilding.Org): 8760 rows parsed, 0 bad;
  monthly mean daily direct-normal irradiance equals the file's own .stat table (annual 2485 vs 2484 kWh/m2); UI loads in ~0.5 s, no console errors.
  These files are third-party and are NOT bundled — download them (WMO_Region_1_Africa/EGY_Egypt) and upload in the tool.
- NOT yet verified: Firefox/Safari; a real phone; results against an independent shading tool (e.g. Ladybug/EnergyPlus) for the same facade.
- Defaults (26 °C threshold, 80 % cut target, 50 % winter retention, 8–16 h occupancy, Jul/Aug holidays) are design assumptions, not code values.

## Large-scale window details (plan + section)
Each facade card (and the printed report, both languages) now includes two to-scale SVG drawings that follow the current device and floor settings:
- **Plan** (horizontal section, top view): wall thickness, opening start/end with width, the two glass lines, overhang outline above (dashed) with projection and side extension, fins at both jambs with depth and tilt angle φ.
- **Section** (vertical, through window centre): floor-to-floor height, sill, window height, head, gap, overhang projection, the two glass lines, fin seen beyond, level marks, and dashed rays showing the typical (energy-weighted median) profile angle of overheated vs cool-period sun through the overhang tip with the % of window shaded.
New inputs: *Window opening width* (= fin spacing S, relabelled) and *Wall thickness* (drawing only, default 0.25 m). Drawings are schematic (frames, brackets and device thickness not to scale); warnings appear if sill+window reaches the slab above or the overhang clashes with the floor above.
Tests: `node tests/run.js` (180 checks) and `tests/e2e.playwright.js` (drawings render, values match inputs, present in report, no horizontal scroll on mobile).
