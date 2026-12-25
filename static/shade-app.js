(function () {
'use strict';
var $ = function (id) { return document.getElementById(id); };
var S = Shading, Sun = SunCore, R = Math.PI / 180;
var EMB = !!document.getElementById('sd'); // embedded in the site page: language follows the site's language button
var ar = false; try { ar = EMB ? document.documentElement.dataset.lang === 'ar' : localStorage.getItem('shade-lang') === 'ar'; } catch (e) {}

/* ================= i18n ================= */
var T = {
 title: ['Shading Device Designer', 'مصمم كاسرات الشمس'],
 subtitle: ['Preliminary sizing of horizontal and vertical shading devices per facade • schools & educational buildings in Egypt', 'تحديد مبدئي لمقاسات الكاسرات الأفقية والرأسية لكل واجهة • المباني التعليمية في مصر'],
 back: ['← All tools', '→ كل الأدوات'], sunpath: ['Sun path calculator', 'حاسبة مسار الشمس'],
 s1: ['1. Building plan', '١. المسقط الأفقي للمبنى'], pmode: ['Plan input', 'طريقة إدخال المسقط'], pRect: ['Rectangle + rotation', 'مستطيل + زاوية دوران'], pPoly: ['Polygon (vertex coordinates)', 'مضلع (إحداثيات الأركان)'],
 north: ['Plan-up direction (° clockwise from true north)', 'اتجاه أعلى المسقط (° مع عقارب الساعة من الشمال الحقيقي)'],
 rw: ['Width along plan X (m)', 'العرض على محور X (م)'], rd: ['Depth along plan Y (m)', 'العمق على محور Y (م)'],
 poly: ['Vertices x,y in metres, one per line (plan X right, Y up)', 'إحداثيات الأركان x,y بالمتر، ركن في كل سطر (X يمين، Y أعلى)'],
 planHelp: ['Each edge is treated as a facade; its outward normal gives the facade orientation. Edges shorter than 0.5 m are ignored.', 'كل ضلع يُعامل كواجهة، ويحدد العمودي الخارجي عليه اتجاهها. تُهمل الأضلاع الأقصر من 0.5 م.'],
 s2: ['2. Climate and occupancy', '٢. المناخ وأوقات الإشغال'], csrc: ['Climate source', 'مصدر بيانات المناخ'],
 cEpw: ['EPW weather file (recommended)', 'ملف مناخ EPW (موصى به)'], cMan: ['Manual: latitude + overheated months (clear sky)', 'يدوي: خط العرض + شهور الحرارة (سماء صافية)'],
 epwFile: ['EPW file', 'ملف EPW'], lat: ['Latitude (°, north +)', 'خط العرض (°، الشمال +)'], lon: ['Longitude (°, east +)', 'خط الطول (°، الشرق +)'],
 tz: ['Standard-time UTC offset (h)', 'فرق التوقيت القياسي عن UTC (ساعة)'], overM: ['Overheated months (shade these)', 'الشهور الحارة (المطلوب تظليلها)'],
 crit: ['Overheated-hour criterion', 'معيار الساعات الحارة'], cmode: ['Criterion', 'المعيار'], cFixed: ['Fixed dry-bulb threshold', 'حد ثابت لدرجة الحرارة'],
 cAdapt: ['Adaptive comfort upper limit (ASHRAE 55, 80%)', 'الحد الأعلى للراحة التكيفية (ASHRAE 55، قبول 80%)'], thr: ['Threshold (°C)', 'الحد (°م)'],
 occ: ['Occupancy (educational building)', 'أوقات الإشغال (مبنى تعليمي)'], occS: ['Occupied from (local hour)', 'الإشغال من الساعة'], occE: ['Occupied until (local hour)', 'الإشغال حتى الساعة'],
 dni: ['Ignore hours with direct beam below (W/m²)', 'تجاهل الساعات التي يقل فيها الإشعاع المباشر عن (واط/م²)'], occM: ['Occupied months (untick holidays)', 'شهور الإشغال (ألغِ الإجازات)'],
 s3: ['3. Window and design goals', '٣. الشباك وأهداف التصميم'], Hw: ['Window height (m)', 'ارتفاع الشباك (م)'], gap: ['Gap: overhang above window head (m)', 'المسافة بين الكاسر الأفقي وأعلى الشباك (م)'],
 Sp: ['Fin spacing = window module (m)', 'تباعد الزعانف = مديول الشباك (م)'], tgt: ['Target cut of overheated direct sun (%)', 'نسبة خفض الشمس المباشرة في الفترة الحارة (%)'],
 ret: ['Minimum cool-period sun retained (%)', 'أدنى نسبة تُحفظ من شمس الفترة المعتدلة (%)'], Pmax: ['Max overhang projection (m)', 'أقصى بروز للكاسر الأفقي (م)'], Dmax: ['Max fin depth (m)', 'أقصى عمق للزعنفة (م)'],
 s4: ['4. Results per facade', '٤. النتائج لكل واجهة'], prCur: ['Print report (current language)', 'طباعة التقرير (اللغة الحالية)'], prBoth: ['Print bilingual report (EN + AR)', 'طباعة تقرير ثنائي اللغة (عربي + إنجليزي)'],
 s5: ['Method and limitations', 'المنهج والقيود'],
 pSq: ['Square', 'مربع'], pCirc: ['Circle (8 compass sectors)', 'دائرة (٨ قطاعات اتجاهية)'], pL: ['L-shape', 'حرف L'], pU: ['U-shape (open towards plan top)', 'حرف U (مفتوح ناحية أعلى المسقط)'], pH: ['H-shape', 'حرف H'],
 lSide: ['Side length (m)', 'طول الضلع (م)'], lDia: ['Diameter (m)', 'القطر (م)'], rt: ['Wing / arm thickness (m)', 'سمك الجناح / الذراع (م)'],
 eThick: ['Wing thickness must be > 0, smaller than the depth, and smaller than the width (L) or half the width (U, H).', 'سمك الجناح يجب أن يكون أكبر من صفر وأقل من العمق، وأقل من العرض (L) أو نصف العرض (U وH).'],
 s3b: ['Floor and surroundings', 'الدور والمحيط'], nfl: ['Number of floors', 'عدد الأدوار'], fh: ['Floor-to-floor height (m)', 'ارتفاع الدور (م)'], sill: ['Window sill height above floor (m)', 'ارتفاع جلسة الشباك عن الأرضية (م)'],
 floorSel: ['Design the devices for floor', 'تصميم الكاسرات للدور'], floorWorst: ['Most exposed floor (worst case)', 'الدور الأكثر تعرضاً للشمس (أسوأ حالة)'],
 floorNames: [['Ground floor', '1st floor', '2nd floor', '3rd floor', '4th floor', '5th floor', '6th floor', '7th floor', '8th floor', '9th floor', '10th floor', '11th floor'], ['الدور الأرضي', 'الدور الأول', 'الدور الثاني', 'الدور الثالث', 'الدور الرابع', 'الدور الخامس', 'الدور السادس', 'الدور السابع', 'الدور الثامن', 'الدور التاسع', 'الدور العاشر', 'الدور الحادي عشر']],
 obsTitle: ['Opposite buildings / trees (optional)', 'مبانٍ أو أشجار مقابلة (اختياري)'],
 obsHelp: ['For each facade direction enter the height of the obstruction (m above ground) and its distance from the facade (m). It is treated as a continuous wall facing the facade, so it removes all direct sun below its elevation angle as seen from the window. This is what makes floors differ: the sun angles themselves are identical on every floor, but lower floors are more obstructed and may need smaller devices. Height 0 = no obstruction.', 'لكل اتجاه واجهة أدخل ارتفاع العائق (م فوق الأرض) وبعده عن الواجهة (م). يُعامل كحائط متصل مقابل للواجهة فيحجب كل الشمس المباشرة تحت زاوية ارتفاعه كما تُرى من الشباك. وهذا هو سبب اختلاف الأدوار: زوايا الشمس نفسها واحدة في كل الأدوار، لكن الأدوار السفلى أكثر حجباً وقد تحتاج كاسرات أصغر. الارتفاع 0 = لا يوجد عائق.'],
 obsH: ['Height (m)', 'الارتفاع (م)'], obsD: ['Distance (m)', 'البعد (م)'], obsDir: ['Direction', 'الاتجاه'],
 eFloor: ['Floors 1–12, floor height 2.5–8 m, sill 0–3 m.', 'الأدوار 1–12، ارتفاع الدور 2.5–8 م، الجلسة 0–3 م.'], eObs: ['Obstruction height must be 0–200 m and its distance 0.5–500 m.', 'ارتفاع العائق 0–200 م وبعده 0.5–500 م.'],
 floorLine: ['Designed for: {0} — window mid-height {1} m above ground — obstruction angle {2}°', 'مصمم للدور: {0} — منتصف الشباك على ارتفاع {1} م عن الأرض — زاوية العائق {2}°'],
 floorTbl: ['This device on each floor', 'هذا الكاسر على كل دور'], fCol: ['Floor', 'الدور'], fObs: ['Obstruction angle °', 'زاوية العائق °'], fBase: ['Overheated sun, no device (kWh/m²)', 'الشمس الحارة بدون كاسر (كيلوواط ساعة/م²)'],
 curvedNote: ['Curved facade: each compass sector is evaluated at its central azimuth (the real facade varies ±22.5° across the sector).', 'واجهة منحنية: يُقيَّم كل قطاع اتجاهي عند سمته المركزي (والواجهة الفعلية تتغير ±22.5° داخل القطاع).'],
 Sp: ['Window opening width = fin spacing (m)', 'عرض فتحة الشباك = تباعد الزعانف (م)'], tw: ['Wall thickness — drawings only (m)', 'سمك الحائط — للرسم فقط (م)'],
 detT: ['Large-scale details at the window', 'تفاصيل بمقياس كبير عند الشباك'],
 months: [['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر']],
 dirs: [{N:'North',NE:'North-east',E:'East',SE:'South-east',S:'South',SW:'South-west',W:'West',NW:'North-west'}, {N:'الشمالية',NE:'الشمالية الشرقية',E:'الشرقية',SE:'الجنوبية الشرقية',S:'الجنوبية',SW:'الجنوبية الغربية',W:'الغربية',NW:'الشمالية الغربية'}],
 facade: ['{0} facade', 'الواجهة {0}'], facInfo: ['Azimuth {0}° • plan edge(s) {1} • total length {2} m', 'السمت {0}° • ضلع/أضلاع المسقط {1} • الطول الكلي {2} م'],
 // errors
 eFew: ['Polygon needs at least 3 vertices.', 'المضلع يحتاج 3 أركان على الأقل.'], eNan: ['Every line must be "x,y" with numbers.', 'كل سطر يجب أن يكون "x,y" بأرقام.'],
 eDup: ['Two consecutive vertices coincide.', 'ركنان متتاليان متطابقان.'], eArea: ['Polygon has zero area.', 'مساحة المضلع صفر.'], eCross: ['Polygon edges cross each other.', 'أضلاع المضلع تتقاطع.'],
 eRect: ['Width and depth must be numbers between 1 and 1000 m.', 'العرض والعمق يجب أن يكونا بين 1 و1000 م.'], eNorth: ['Direction must be a number.', 'الاتجاه يجب أن يكون رقماً.'],
 eNoFac: ['No facade longer than 0.5 m.', 'لا توجد واجهة أطول من 0.5 م.'],
 eLat: ['Latitude must be between -90 and 90.', 'خط العرض بين -90 و90.'], eLon: ['Longitude must be between -180 and 180.', 'خط الطول بين -180 و180.'], eTz: ['UTC offset must be between -12 and 14.', 'فرق التوقيت بين -12 و14.'],
 eOcc: ['Occupied hours: 0 ≤ from < until ≤ 24, DNI cut-off ≥ 0, threshold 0–60 °C, at least one occupied month.', 'ساعات الإشغال: 0 ≤ من < حتى ≤ 24، حد الإشعاع ≥ 0، الحد الحراري 0–60°م، وشهر إشغال واحد على الأقل.'],
 eMonths: ['Select at least one overheated month.', 'اختر شهراً حاراً واحداً على الأقل.'],
 eWin: ['Window height > 0, gap ≥ 0, spacing > 0, wall 0.05–1 m, target 1–100 %, retention 0–100 %, max projection 0.1–5 m, max fin depth 0.1–3 m.', 'ارتفاع الشباك > 0، المسافة ≥ 0، التباعد > 0، سمك الحائط 0.05–1 م، الهدف 1–100%، الاحتفاظ 0–100%، أقصى بروز 0.1–5 م، أقصى عمق 0.1–3 م.'],
 eEpw: ['This does not look like an EPW file (first line must start with LOCATION).', 'الملف لا يبدو EPW (يجب أن يبدأ أول سطر بكلمة LOCATION).'],
 eEpwShort: ['EPW file is incomplete ({0} data rows; a full year has 8760).', 'ملف EPW ناقص ({0} صفاً؛ السنة الكاملة 8760).'], eEpwHead: ['EPW header has invalid location data.', 'بيانات الموقع في رأس ملف EPW غير صحيحة.'],
 needEpw: ['Upload an EPW file, or switch to manual mode.', 'ارفع ملف EPW أو انتقل إلى الوضع اليدوي.'],
 clim: ['{0}, {1} • lat {2}° lon {3}° • UTC{4} • {5} h overheated & occupied ({6} h occupied) • threshold {7}', '{0}، {1} • عرض {2}° طول {3}° • UTC{4} • {5} ساعة حارة ومشغولة (من {6} ساعة إشغال) • الحد {7}'],
 climMan: ['Manual mode: lat {0}° lon {1}° UTC{2} • clear-sky direct beam (no clouds) • {3} h overheated & occupied', 'الوضع اليدوي: عرض {0}° طول {1}° UTC{2} • إشعاع مباشر لسماء صافية (بدون غيوم) • {3} ساعة حارة ومشغولة'],
 thrAdapt: ['adaptive (0.31·T̄month + 21.3)', 'تكيفي (0.31·متوسط الشهر + 21.3)'], thrFix: ['{0} °C', '{0} °م'],
 // metrics
 mBase: ['Overheated direct sun, no device', 'الشمس المباشرة الحارة بدون كاسر'], mWith: ['With device', 'مع الكاسر'], mRed: ['Reduction of overheated sun', 'خفض الشمس في الفترة الحارة'],
 mRet: ['Cool-period sun retained', 'شمس الفترة المعتدلة المحفوظة'], mExt: ['Side extension each end', 'امتداد الكاسر الجانبي من كل طرف'], kwh: ['kWh/m²', 'كيلوواط ساعة/م²'],
 ctl: ['Device (editable)', 'الكاسر (قابل للتعديل)'], tNone: ['None', 'بدون'], tOver: ['Horizontal overhang', 'كاسر أفقي (بروجولة)'], tFins: ['Vertical fins', 'زعانف رأسية'], tEgg: ['Egg-crate (overhang + fins)', 'شبكي (أفقي + رأسي)'],
 cP: ['Projection P (m)', 'البروز P (م)'], cD: ['Fin depth (m)', 'عمق الزعنفة (م)'], cT: ['Fin tilt (° + clockwise from facade normal)', 'ميل الزعنفة (° + مع عقارب الساعة عن عمودي الواجهة)'], apply: ['Apply recommendation', 'تطبيق التوصية'],
 recNone: ['Direct sun on this facade during overheated occupied hours is small ({0} kWh/m²): no solar-control device is required for this facade.', 'الشمس المباشرة على هذه الواجهة في الساعات الحارة المشغولة محدودة ({0} كيلوواط ساعة/م²): لا حاجة لكاسر شمس لهذه الواجهة.'],
 recOver: ['Recommended: horizontal overhang, projection {0} m (gap {1} m above the window head), extending {2} m beyond each side of the window.', 'التوصية: كاسر أفقي بروز {0} م (على بعد {1} م فوق أعلى الشباك) ويمتد {2} م خارج كل جانب من الشباك.'],
 recFins: ['Recommended: vertical fins, depth {0} m, spacing {1} m, tilted {2}° ({3}).', 'التوصية: زعانف رأسية بعمق {0} م وتباعد {1} م ومائلة {2}° ({3}).'],
 recEgg: ['Recommended: egg-crate — overhang {0} m plus vertical fins {1} m deep at {2} m spacing, tilted {3}° ({4}).', 'التوصية: كاسر شبكي — أفقي {0} م مع زعانف رأسية عمق {1} م بتباعد {2} م ومائلة {3}° ({4}).'],
 tiltCw: ['clockwise from the facade normal', 'مع عقارب الساعة عن عمودي الواجهة'], tiltCcw: ['counter-clockwise from the facade normal', 'عكس عقارب الساعة عن عمودي الواجهة'], tiltZero: ['perpendicular to facade', 'عمودية على الواجهة'],
 recMet: ['It cuts {0}% of overheated direct sun while keeping {1}% of cool-period sun (goals: ≥ {2}% and ≥ {3}%).', 'تخفض {0}% من الشمس المباشرة الحارة وتحتفظ بـ {1}% من شمس الفترة المعتدلة (الأهداف: ≥ {2}% و ≥ {3}%).'],
 recUnmet: ['Goal NOT met within the size limits: the best option keeps {1}% of cool-period sun but cuts only {0}% of overheated sun (target {2}%). Consider movable/adjustable louvres, a smaller or better-oriented window, lower-SHGC glazing, or a larger size limit.', 'الهدف لم يتحقق ضمن حدود المقاس: أفضل خيار يحفظ {1}% من شمس الفترة المعتدلة لكنه يخفض {0}% فقط من الشمس الحارة (الهدف {2}%). فكّر في كاسرات متحركة، أو تصغير الشباك/تغيير موضعه، أو زجاج منخفض معامل اكتساب الحرارة، أو رفع حد المقاس.'],
 custom: ['Showing your edited device.', 'يُعرض الكاسر المعدّل بواسطتك.'],
 hsaTitle: ['HSA / VSA (°) — sun hitting this facade, local standard time', 'زاويتا الظل HSA / VSA (°) — الشمس على هذه الواجهة، بالتوقيت المحلي القياسي'],
 dates: [['21 Jun (summer solstice)', '21 Mar / 23 Sep (equinox)', '21 Dec (winter solstice)'], ['٢١ يونيو (الانقلاب الصيفي)', '٢١ مارس / ٢٣ سبتمبر (الاعتدال)', '٢١ ديسمبر (الانقلاب الشتوي)']],
 hsaNote: ['HSA = sun azimuth − facade azimuth (+ sun on the clockwise side). VSA = profile angle = atan(tan altitude / cos HSA). "—" = sun not on the facade.', 'HSA = سمت الشمس − سمت الواجهة (+ الشمس في جهة عقارب الساعة). VSA = زاوية القطاع = atan(tan الارتفاع / cos HSA). "—" = الشمس لا تسقط على الواجهة.'],
 maskTitle: ['Shading mask on the sun-path chart', 'قناع الظل على مخطط مسار الشمس'],
 maskNote: ['Blue = sky directions where the device shades the window; grey hatch = behind the facade; red dots = overheated occupied hours; curves = 21 Dec / 21 Mar / 21 Jun. North up, east right.', 'الأزرق = اتجاهات السماء التي يظلل فيها الكاسر الشباك؛ التظليل الرمادي = خلف الواجهة؛ النقاط الحمراء = الساعات الحارة المشغولة؛ المنحنيات = ٢١ ديسمبر / ٢١ مارس / ٢١ يونيو. الشمال لأعلى والشرق يميناً.'],
 curveTitle: ['Overhang size vs. performance', 'مقاس الكاسر الأفقي مقابل الأداء'], curveRed: ['overheated sun cut', 'خفض الشمس الحارة'], curveRet: ['cool-period sun kept', 'شمس معتدلة محفوظة'],
 warnNoSun: ['No direct sun reaches any facade in the occupied overheated hours with these settings.', 'لا تصل شمس مباشرة لأي واجهة في الساعات الحارة المشغولة بهذه الإعدادات.'],
 // report
 rTitle: ['Shading device sizing report', 'تقرير تحديد مقاسات كاسرات الشمس'], rProj: ['Inputs', 'المدخلات'], rRes: ['Recommendations and results', 'التوصيات والنتائج'], rTab: ['HSA / VSA tables', 'جداول HSA / VSA'],
 rLim: ['Assumptions and limitations', 'الافتراضات والقيود'], rFac: ['Facade', 'الواجهة'], rDev: ['Device', 'الكاسر'], rDate: ['Generated', 'تاريخ الإنشاء'],
 rPlanLbl: ['Plan', 'المسقط'], rCrit: ['Criterion', 'المعيار'], rOcc: ['Occupancy', 'الإشغال'], rWin: ['Window / goals', 'الشباك / الأهداف'],
 methodHtml: [
  '<p><b>Preliminary design aid — not a code-compliance, energy-simulation or engineering certification tool.</b> Results must be reviewed by a qualified designer and checked against the applicable Egyptian code and project requirements.</p><ul><li><b>Sun position:</b> NOAA Solar Calculator algorithm (after Meeus), verified against NREL SPA (pvlib): max difference 0.006° altitude, 0.023° azimuth over 63 test cases (incl. Cairo, Alexandria, Aswan).</li><li><b>Angles:</b> HSA = sun azimuth − facade azimuth; VSA (profile angle) = atan(tan altitude / cos HSA). Facade azimuth = azimuth of the outward normal of each plan edge, relative to <i>true</i> north.</li><li><b>Overhang:</b> shaded window height = P·tan(VSA) − gap (full-width overhang). <b>Fins:</b> shaded width = Dv·|sin φ − cos φ·tan HSA| (spacing = window module, full-height fins, φ = tilt). <b>Egg-crate:</b> sunlit fraction = (1 − overhang shaded) × (1 − fins shaded). These closed forms were checked against independent ray-casting (max error 0.9% over 400 random geometries).</li><li><b>Metric:</b> hourly direct-beam energy on the window plane (DNI·cos incidence, from the EPW) during <i>occupied</i> hours, split into overheated hours (to be blocked) and cool hours (to be kept). Sun position at mid-hour of each EPW hour (local standard time). The recommendation is the smallest device meeting both goals.</li><li><b>Overheated hours:</b> fixed dry-bulb threshold (default 26 °C is an assumption, not a code value) or adaptive upper limit 0.31·T̄ + 21.3 °C using the monthly mean as a proxy for the running-mean outdoor temperature (ASHRAE 55 is formally for naturally ventilated spaces with 10–33.5 °C means).</li><li><b>Floors and surroundings:</b> sun angles are the same on every floor. Floors differ only through obstructions you enter (opposite buildings/trees, modelled as an infinite wall at a given height and distance): direct sun below the obstruction elevation angle (seen from the window mid-height) is removed. Without obstructions all floors give identical results; trees and irregular obstructions are not modelled.</li><li><b>Large-scale details:</b> the plan and section are drawn from your inputs at the same assumptions as the calculation (glass plane = facade plane, projections measured from it, fins at both jambs, overhang full-width plus the side extension). Dashed rays show the typical (energy-weighted median) profile angle of the overheated and cool-period sun through the overhang tip. Frames, slab edges, brackets and thicknesses of devices are schematic.</li><li><b>When no device is recommended:</b> a facade is skipped if its overheated direct beam is below 10 kWh/m² or below 10% of the sunniest facade. <b>Side extension</b> = P·tan(HSA covering 90% of the overheated beam energy, max 60°). Fin tilt is limited to ±45°.</li><li><b>Manual mode</b> uses a clear-sky (Meinel) direct beam — it over-estimates real sun hours; prefer an EPW.</li></ul><p><b>Not modelled:</b> diffuse and reflected radiation, glass properties, window recess, device thickness and slat spacing, finite device edges (use the suggested side extension), shading by the building\'s own wings, neighbouring buildings and trees, terrain, daylight/glare/view and ventilation effects, weekends, Egyptian daylight-saving time (EPW is in standard time), and cost/structure. The shading target and retention are design goals you choose, not code limits.</p>',
  '<p><b>أداة مساعدة للتصميم المبدئي — وليست أداة للتحقق من اشتراطات الكود أو لمحاكاة الطاقة أو لاعتماد هندسي.</b> يجب أن يراجع النتائج مصمم مؤهل وأن تُطابق مع الكود المصري المعمول به ومتطلبات المشروع.</p><ul><li><b>موضع الشمس:</b> خوارزمية NOAA (وفق Meeus) وقد جرى التحقق منها مقابل NREL SPA (عبر pvlib): أقصى فرق 0.006° في الارتفاع و0.023° في السمت على 63 حالة (منها القاهرة والإسكندرية وأسوان).</li><li><b>الزوايا:</b> HSA = سمت الشمس − سمت الواجهة؛ VSA (زاوية القطاع) = atan(tan الارتفاع / cos HSA). سمت الواجهة هو سمت العمودي الخارجي على كل ضلع بالنسبة للشمال <i>الحقيقي</i>.</li><li><b>الكاسر الأفقي:</b> ارتفاع الجزء المظلل من الشباك = P·tan(VSA) − المسافة (بعرض كامل). <b>الزعانف:</b> العرض المظلل = Dv·|sin φ − cos φ·tan HSA| (التباعد = مديول الشباك، زعانف بكامل الارتفاع، φ = الميل). <b>الشبكي:</b> الجزء المشمس = (1 − المظلل بالأفقي) × (1 − المظلل بالزعانف). جرى التحقق من هذه الصيغ بتتبع أشعة مستقل (أقصى خطأ 0.9% على 400 هندسة عشوائية).</li><li><b>المقياس:</b> طاقة الإشعاع المباشر الساعية على مستوى الشباك (DNI·cos زاوية السقوط من ملف EPW) خلال ساعات <i>الإشغال</i>، مقسمة إلى ساعات حارة (يُراد حجبها) وساعات معتدلة (يُراد الاحتفاظ بها). موضع الشمس عند منتصف كل ساعة (بالتوقيت المحلي القياسي). التوصية هي أصغر كاسر يحقق الهدفين.</li><li><b>الساعات الحارة:</b> حد ثابت لدرجة الحرارة (الافتراضي 26°م افتراض وليس قيمة كودية) أو الحد الأعلى التكيفي 0.31·متوسط الشهر + 21.3°م بوصف متوسط الشهر بديلاً عن المتوسط المتحرك (ASHRAE 55 رسمياً للفراغات المهواة طبيعياً ومتوسطات 10–33.5°م).</li><li><b>الأدوار والمحيط:</b> زوايا الشمس واحدة في كل الأدوار، وتختلف الأدوار فقط بالعوائق التي تدخلها (مبانٍ أو أشجار مقابلة تُمثَّل كحائط لانهائي بارتفاع وبعد محددين): تُحجب الشمس المباشرة تحت زاوية ارتفاع العائق كما تُرى من منتصف الشباك. بدون عوائق تتطابق نتائج كل الأدوار؛ ولا تُمثَّل الأشجار أو العوائق غير المنتظمة.</li><li><b>التفاصيل بمقياس كبير:</b> يُرسم المسقط والقطاع من مدخلاتك وبنفس افتراضات الحساب (مستوى الزجاج = مستوى الواجهة وتُقاس منه البروزات، الزعانف عند جانبي الفتحة، الكاسر الأفقي بكامل العرض مع الامتداد الجانبي). تُظهر الخطوط المتقطعة زاوية القطاع النموذجية (الوسيط الموزون بالطاقة) للشمس الحارة والمعتدلة المارة بطرف الكاسر. الإطارات وحواف البلاطات والمساند وسماكة الكاسرات تخطيطية.</li><li><b>متى لا يُوصى بكاسر:</b> تُهمل الواجهة إذا كان الإشعاع المباشر الحار عليها أقل من 10 كيلوواط ساعة/م² أو أقل من 10% من أكثر الواجهات تعرضاً للشمس. <b>الامتداد الجانبي</b> = P·tan(زاوية HSA التي تغطي 90% من طاقة الإشعاع الحار، بحد أقصى 60°). ميل الزعانف محدود بـ ±45°.</li><li><b>الوضع اليدوي</b> يستخدم إشعاعاً مباشراً لسماء صافية (Meinel) وهو يبالغ في ساعات الشمس الفعلية؛ فضّل ملف EPW.</li></ul><p><b>غير مُمثَّل في النموذج:</b> الإشعاع المنتشر والمنعكس، خصائص الزجاج، عمق تراجع الشباك داخل الحائط، سماكة الكاسر وتباعد الشرائح، حواف الكاسر المحدودة (استخدم الامتداد الجانبي المقترح)، تظليل أجنحة المبنى لبعضها، المباني المجاورة والأشجار، التضاريس، الإضاءة الطبيعية والانبهار والمنظر والتهوية، العطلات الأسبوعية، التوقيت الصيفي المصري (ملف EPW بالتوقيت القياسي)، التكلفة والإنشاء. هدف الخفض ونسبة الاحتفاظ أهداف تصميمية تختارها أنت وليست حدوداً كودية.</p>']
};
Object.assign(T, {
 s1: ['1. City and building plan', '١. المدينة والمسقط الأفقي للمبنى'], city: ['City (built-in climate data)', 'المدينة (بيانات مناخ جاهزة)'],
 pmode: ['Building shape', 'شكل المبنى'], pRect: ['Rectangle', 'مستطيل'], pPoly: ['Corner coordinates', 'إحداثيات الأركان'],
 cOwn: ['Other: upload my own EPW file', 'أخرى: رفع ملف EPW خاص بي'], cMan: ['Other: manual latitude (no weather file)', 'أخرى: خط عرض يدوي (بدون ملف طقس)'],
 sFW: ['2. Floor and window', '٢. الدور والشباك'], s4: ['3. Results per facade', '٣. النتائج لكل واجهة'], Sp: ['Window width (m)', 'عرض الشباك (م)'],
 planHelp: ['Each wall of the plan is treated as a facade. Walls are drawn as the thick outline; the inside is empty floor.', 'كل حائط في المسقط يُعامل كواجهة. تُرسم الحوائط بخط سميك والداخل فراغ.'],
 simpleHelp: ['Everything else uses safe defaults for schools in Egypt. You can change them in Appendix A.', 'كل ما عدا ذلك يعتمد قيمًا افتراضية مناسبة للمدارس في مصر، ويمكن تغييرها من الملحق أ.'],
 appT: ['Appendices', 'الملحقات'], appA: ['Appendix A — Advanced settings (the defaults suit most uses)', 'الملحق أ — إعدادات متقدمة (القيم الافتراضية تناسب أغلب الحالات)'],
 appAhelp: ['Change these only if you know why. The results update immediately. If a value here is invalid, this section opens by itself.', 'غيّر هذه القيم فقط إذا كنت تعرف سببها. تتحدث النتائج فورًا، وإذا كانت قيمة هنا غير صحيحة يُفتح هذا القسم تلقائيًا.'],
 goals: ['Design goals and limits', 'أهداف التصميم وحدوده'], geo: ['Window and storey details', 'تفاصيل الشباك والدور'],
 s5: ['Appendix C — Method and limitations', 'الملحق ج — المنهج والقيود'], appB: ['Appendix B — What this version changed and how to read the results', 'الملحق ب — ما الذي تغيّر في هذه النسخة وكيف تقرأ النتائج'],
 appD: ['Appendix D — Climate data and credits', 'الملحق د — بيانات المناخ والمصادر'],
 loadingCity: ['Loading climate data…', 'جارٍ تحميل بيانات المناخ…'], eCity: ['The climate data for this city could not be loaded. Check your connection or upload an EPW file.', 'تعذّر تحميل بيانات المناخ لهذه المدينة. تحقّق من الاتصال أو ارفع ملف EPW.'],
 appBHtml: [
  '<ul><li><b>Simple first screen:</b> choose the city, the building shape and size, the number of floors, the floor to design for and the window size. Everything else (overheating threshold, school hours and holidays, design goals, floor height, sill, wall thickness, opposite buildings) is in Appendix A with defaults suited to schools in Egypt.</li><li><b>Built-in climate:</b> typical-year weather for ten Egyptian cities is included, so no file is needed. You can still upload your own EPW file or use manual mode.</li><li><b>Plan drawing:</b> the building is drawn as a floor plan (walls as a thick outline, empty inside), not as a solid block. Each wall is a facade.</li><li><b>Reading a result card:</b> the recommendation says which device (overhang, vertical fins or egg-crate), its size in metres and the fin angle. “Cut” is the share of the unwanted (overheated-hours) direct sun that is blocked; “kept” is the share of cool-period sun (winter) that still reaches the window. HSA/VSA are the horizontal and vertical shadow angles. The plan and section show where the device sits relative to the window, and the table shows each floor.</li><li><b>When it says “no device needed”</b> the facade receives little unwanted direct sun, usually the north facade in Egypt.</li></ul>',
  '<ul><li><b>شاشة أولى بسيطة:</b> اختر المدينة وشكل المبنى ومقاسه وعدد الأدوار والدور المطلوب التصميم له ومقاس الشباك. وكل ما عدا ذلك (حد السخونة، ساعات الدراسة والإجازات، أهداف التصميم، ارتفاع الدور والجلسة، سمك الحائط، المباني المقابلة) موجود في الملحق أ بقيم افتراضية مناسبة للمدارس في مصر.</li><li><b>مناخ جاهز:</b> بيانات طقس لسنة نموذجية لعشر مدن مصرية مدمجة، فلا حاجة لرفع ملف. ويمكنك رفع ملف EPW خاص بك أو استخدام الوضع اليدوي.</li><li><b>رسم المسقط:</b> يُرسم المبنى كمسقط أفقي (الحوائط بخط سميك والداخل فراغ) وليس ككتلة مصمتة، وكل حائط يُعد واجهة.</li><li><b>كيف تقرأ بطاقة النتيجة:</b> تذكر التوصية نوع الكاسر (أفقي أو زعانف رأسية أو شبكي) ومقاسه بالمتر وزاوية الزعانف. «الخفض» هو نسبة الشمس المباشرة غير المرغوبة (في الساعات الحارة) التي يمنعها الكاسر، و«المحتفظ به» هو نسبة شمس الفترة المعتدلة (الشتاء) التي ما زالت تصل إلى الشباك. HSA وVSA هما زاويتا الظل الأفقية والرأسية. ويبيّن المسقط والقطاع موضع الكاسر بالنسبة للشباك، ويعرض الجدول كل دور.</li><li><b>عند ظهور «لا حاجة لكاسر»</b> فالواجهة تتلقى شمسًا مباشرة غير مرغوبة قليلة، وغالبًا هي الواجهة الشمالية في مصر.</li></ul>'],
 appDHtml: [
  '<p>Built-in climate files are typical meteorological years (TMYx 2009–2023) from <b>climate.onebuilding.org</b> (Climate.OneBuilding.Org, Greg Mowat/ Big Ladder Software ecosystem), licensed <b>CC BY 4.0</b>. Only the dry-bulb temperature and direct normal irradiance for 8760 hours were kept, in compact form. Stations: Cairo Intl. Airport, Helwan, Alexandria (Nozha) Intl. Airport, Aswan Intl. Airport, Luxor Intl. Airport, Sohag Airport, Asyut Intl. Airport, Hurghada Intl. Airport, Mersa Matruh Airport and Port Said Airport. The weather station may differ from your site (microclimate, urban heat island), so use your own EPW file when you have one.</p>',
  '<p>ملفات المناخ الجاهزة هي سنوات أرصاد نموذجية (TMYx 2009–2023) من موقع <b>climate.onebuilding.org</b> ومرخّصة بترخيص <b>CC BY 4.0</b>. احتُفظ فقط بدرجة حرارة الهواء والإشعاع الشمسي المباشر العمودي لـ 8760 ساعة بصيغة مضغوطة. المحطات: مطار القاهرة الدولي، حلوان، مطار الإسكندرية (النزهة)، مطار أسوان الدولي، مطار الأقصر الدولي، مطار سوهاج، مطار أسيوط الدولي، مطار الغردقة الدولي، مطار مرسى مطروح، ومطار بورسعيد. قد تختلف محطة الأرصاد عن موقعك (مناخ محلي وجزيرة حرارية حضرية)، فاستخدم ملف EPW الخاص بك إن توفر.</p>']
});
var CITIES = [['cairo', 'Cairo', 'القاهرة'], ['helwan', 'Helwan', 'حلوان'], ['alexandria', 'Alexandria', 'الإسكندرية'], ['aswan', 'Aswan', 'أسوان'], ['luxor', 'Luxor', 'الأقصر'],
  ['sohag', 'Sohag', 'سوهاج'], ['asyut', 'Asyut', 'أسيوط'], ['hurghada', 'Hurghada', 'الغردقة'], ['matrouh', 'Mersa Matruh', 'مرسى مطروح'], ['portsaid', 'Port Said', 'بورسعيد']];
var cityCache = {}, cityBusy = {}, cityErr = {};
function isCity(v) { return CITIES.some(function (c) { return c[0] === v; }); }
function climateBase() { var b = document.body && document.body.getAttribute('data-base'); return (b == null ? '' : b) + (EMB ? 'static/climate/' : 'climate/'); }
function loadCity(id) {
  if (cityCache[id] || cityBusy[id]) return; cityBusy[id] = true; cityErr[id] = false;
  fetch(climateBase() + id + '.json').then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); }).then(function (j) {
    var MD = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], hours = [], k = 0;
    for (var m = 1; m <= 12; m++) for (var d = 1; d <= MD[m - 1]; d++) for (var h = 1; h <= 24; h++) { hours.push({ y: j.meta.year, m: m, d: d, h: h, t: j.t[k] == null ? null : j.t[k] / 10, dni: j.dni[k] }); k++; }
    var meta = { city: j.meta.city, country: j.meta.country, lat: j.meta.lat, lon: j.meta.lon, tz: j.meta.tz, elev: j.meta.elev, year: j.meta.year };
    cityCache[id] = { hours: hours, meta: meta, tab: null, name: j.en };
  }).catch(function () { cityErr[id] = true; }).then(function () { cityBusy[id] = false; schedule(); });
}
function buildCities() {
  var cur = $('csrc').value, h = '';
  CITIES.forEach(function (c) { h += '<option value="' + c[0] + '">' + c[ar ? 2 : 1] + '</option>'; });
  h += '<option value="epw">' + t('cOwn') + '</option><option value="manual">' + t('cMan') + '</option>';
  $('csrc').innerHTML = h; $('csrc').value = cur || 'cairo'; if ($('csrc').selectedIndex < 0) $('csrc').value = 'cairo';
}
function t(k) { var v = T[k]; if (!v) return k; var s = v[ar ? 1 : 0]; for (var i = 1; i < arguments.length; i++) s = s.replace('{' + (i - 1) + '}', arguments[i]); return s; }
function tl(k, lang) { return T[k][lang]; }
function tf(k, lang) { var v = T[k][lang]; for (var i = 2; i < arguments.length; i++) v = v.replace('{' + (i - 2) + '}', arguments[i]); return v; }

/* ================= state ================= */
var st = { clim: null, groups: [], cfg: null, simple: false, timer: null };
var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
function pad(n) { return (n < 10 ? '0' : '') + n; }
function f0(x) { return Math.round(x).toString(); }
function pct(x) { return Math.round(x * 100); }

/* ================= inputs ================= */
function buildMonths() {
  var o = '', c = '';
  for (var i = 0; i < 12; i++) {
    o += '<label><input type="checkbox" class="om" data-i="' + i + '"' + ([3,4,5,6,7,8,9].indexOf(i) >= 0 ? ' checked' : '') + '><span class="mn" data-m="' + i + '"></span></label>';
    c += '<label><input type="checkbox" class="cm" data-i="' + i + '"' + ((i === 6 || i === 7) ? '' : ' checked') + '><span class="mn" data-m="' + i + '"></span></label>';
  }
  $('overMonths').innerHTML = o; $('occMonths').innerHTML = c;
}
function fillMonthNames() { $$('.mn').forEach(function (e) { e.textContent = T.months[ar ? 1 : 0][+e.dataset.m]; }); }
function num(id) { var s = $(id).value.trim(); return s === '' ? NaN : Number(s); }
function flag(id, bad) { if (bad) $(id).setAttribute('aria-invalid', 'true'); else $(id).removeAttribute('aria-invalid'); }

function readCfg() {
  var errs = { plan: [], clim: [], occ: [], win: [], flr: [] }, c = {};
  c.north = num('north'); flag('north', !isFinite(c.north)); if (!isFinite(c.north)) errs.plan.push(t('eNorth'));
  var poly, mode = $('pmode').value; c.shape = mode; c.circle = null;
  if (mode === 'poly') {
    var pts = [], lines = $('poly').value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean), nanLine = false;
    lines.forEach(function (l) { var p = l.split(/[\s,;\t]+/).filter(Boolean).map(Number); if (p.length !== 2 || !isFinite(p[0]) || !isFinite(p[1])) nanLine = true; else pts.push(p); });
    if (nanLine) errs.plan.push(t('eNan'));
    else { var ve = S.validatePolygon(pts); ve.forEach(function (e) { errs.plan.push(t('e' + e.charAt(0).toUpperCase() + e.slice(1))); }); if (!ve.length) poly = pts; }
    flag('poly', !poly);
  } else {
    var w = num('rw'), d = num('rd'), th = num('rt'), needD = (mode === 'rect' || mode === 'L' || mode === 'U' || mode === 'H'), needT = (mode === 'L' || mode === 'U' || mode === 'H'), key = null;
    if (!(w >= 1 && w <= 1000) || (needD && !(d >= 1 && d <= 1000))) key = 'eRect';
    else if (needT && !(th > 0 && th < d && th < (mode === 'L' ? w : w / 2))) key = 'eThick';
    flag('rw', !(w >= 1 && w <= 1000)); flag('rd', needD && !(d >= 1 && d <= 1000)); flag('rt', key === 'eThick');
    if (key) errs.plan.push(t(key)); else { poly = S.shape(mode, w, d, th); if (mode === 'circle') c.circle = { dia: w }; }
  }
  c.poly = poly;
  c.city = $('csrc').value; c.src = isCity(c.city) ? 'city' : c.city; c.cmode = $('cmode').value; c.thr = num('thr');
  c.occS = num('occS'); c.occE = num('occE'); c.dniMin = num('dni');
  c.occMonths = $$('.cm').map(function (e) { return e.checked; }); c.overMonths = $$('.om').map(function (e) { return e.checked; });
  var okOcc = c.occS >= 0 && c.occE <= 24 && c.occS < c.occE && c.dniMin >= 0 && c.occMonths.some(Boolean) && (c.cmode === 'adaptive' || (c.thr >= 0 && c.thr <= 60));
  flag('occS', !(c.occS >= 0 && c.occS < c.occE)); flag('occE', !(c.occE <= 24)); flag('dni', !(c.dniMin >= 0)); flag('thr', c.cmode === 'fixed' && !(c.thr >= 0 && c.thr <= 60));
  if (!okOcc) errs.occ.push(t('eOcc'));
  if (c.src === 'manual') {
    c.lat = num('mlat'); c.lon = num('mlon'); c.tz = num('mtz');
    flag('mlat', !(Math.abs(c.lat) <= 90)); flag('mlon', !(Math.abs(c.lon) <= 180)); flag('mtz', !(c.tz >= -12 && c.tz <= 14));
    if (!(Math.abs(c.lat) <= 90)) errs.clim.push(t('eLat')); if (!(Math.abs(c.lon) <= 180)) errs.clim.push(t('eLon')); if (!(c.tz >= -12 && c.tz <= 14)) errs.clim.push(t('eTz'));
    if (!c.overMonths.some(Boolean)) errs.clim.push(t('eMonths'));
  }
  c.tw = num('tw'); flag('tw', !(c.tw >= 0.05 && c.tw <= 1)); c.Hw = num('Hw'); c.gap = num('gap'); c.Sp = num('Sp'); c.tgt = num('tgt'); c.ret = num('ret'); c.Pmax = num('Pmax'); c.Dmax = num('Dmax');
  var okW = c.tw >= 0.05 && c.tw <= 1 && c.Hw > 0 && c.gap >= 0 && c.Sp > 0 && c.tgt >= 1 && c.tgt <= 100 && c.ret >= 0 && c.ret <= 100 && c.Pmax >= 0.1 && c.Pmax <= 5 && c.Dmax >= 0.1 && c.Dmax <= 3;
  ['Hw', 'gap', 'Sp', 'tgt', 'ret', 'Pmax', 'Dmax'].forEach(function (k) { var v = num(k); flag(k, !isFinite(v)); });
  if (!okW) errs.win.push(t('eWin'));
  c.nfl = Math.round(num('nfl')); c.fh = num('fh'); c.sill = num('sill'); c.floorSel = $('floorSel').value;
  var okF = c.nfl >= 1 && c.nfl <= 12 && c.fh >= 2.5 && c.fh <= 8 && c.sill >= 0 && c.sill <= 3;
  ['nfl', 'fh', 'sill'].forEach(function (k) { flag(k, !isFinite(num(k))); }); if (!okF) errs.flr.push(t('eFloor'));
  c.obs = {}; var okO = true;
  LABELS8.forEach(function (L) {
    var hs = $('obh_' + L).value.trim(), ds = $('obd_' + L).value.trim(), h = hs === '' ? 0 : Number(hs), d = ds === '' ? 0 : Number(ds);
    var bad = !(h >= 0 && h <= 200) || (h > 0 && !(d >= 0.5 && d <= 500)); flag('obh_' + L, bad); flag('obd_' + L, bad); if (bad) okO = false; c.obs[L] = { h: h, d: d };
  });
  if (!okO) errs.flr.push(t('eObs'));
  c.errs = errs; c.ok = !errs.plan.length && !errs.clim.length && !errs.occ.length && !errs.win.length && !errs.flr.length;
  return c;
}
function showErrs(e) { if (e.occ.length || e.win.length || e.flr.length) $('advDet').open = true;
  $('e_plan').textContent = e.plan.join('\n'); $('e_clim').textContent = e.clim.join('\n'); $('e_occ').textContent = e.occ.join('\n'); $('e_win').textContent = e.win.join('\n'); $('e_flr').textContent = e.flr.join('\n'); }

/* ================= climate ================= */
var epwData = null, epwErr = '';
$('epw').addEventListener('change', function (ev) {
  var f = ev.target.files[0]; epwData = null; epwErr = '';
  if (!f) { schedule(); return; }
  var r = new FileReader();
  r.onload = function () {
    try { epwData = EPW.parse(String(r.result)); epwData.name = f.name; epwData.tab = null; }
    catch (e) { epwData = null; var m = e.message; epwErr = m === 'notEpw' ? t('eEpw') : m === 'badHeader' ? t('eEpwHead') : /^short:/.test(m) ? t('eEpwShort', m.split(':')[1]) : t('eEpw'); }
    schedule();
  };
  r.onerror = function () { epwErr = t('eEpw'); schedule(); };
  r.readAsText(f);
});
var manCache = {};
function getClimate(c) {
  if (c.src === 'city') {
    var cd = cityCache[c.city]; if (!cd) return null;
    var locC = { lat: cd.meta.lat, lon: cd.meta.lon, tz: cd.meta.tz, year: cd.meta.year };
    if (!cd.tab) cd.tab = S.sunTable(cd.hours, locC);
    return { hours: cd.hours, tab: cd.tab, loc: locC, meta: cd.meta, epw: true, name: cd.name };
  }
  if (c.src === 'epw') {
    if (!epwData) return null;
    var loc = { lat: epwData.meta.lat, lon: epwData.meta.lon, tz: epwData.meta.tz, year: epwData.meta.year };
    if (!epwData.tab) epwData.tab = S.sunTable(epwData.hours, loc);
    return { hours: epwData.hours, tab: epwData.tab, loc: loc, meta: epwData.meta, epw: true };
  }
  var key = c.lat + '|' + c.lon + '|' + c.tz;
  if (!manCache[key]) { var loc2 = { lat: c.lat, lon: c.lon, tz: c.tz, year: 2023 }; var y = S.manualYear(loc2); manCache = {}; manCache[key] = { hours: y.hours, tab: y.tab, loc: loc2, meta: null, epw: false }; }
  return manCache[key];
}

/* ================= compute ================= */
function schedule() { clearTimeout(st.timer); $('busy').textContent = ''; st.timer = setTimeout(recompute, 200); }
function groupFacades(list) {
  var g = [];
  list.forEach(function (f) {
    var hit = g.find(function (x) { return Math.abs(S.wrap180(x.az - f.az)) < 0.5; });
    if (hit) { hit.edges.push(f.index); hit.len += f.len; } else g.push({ az: f.az, label: f.label, edges: [f.index], len: f.len });
  });
  return g.sort(function (a, b) { return a.az - b.az; });
}
function recompute() {
  var c = readCfg(); st.cfg = c; showErrs(c.errs);
  if (c.src === 'city' && c.ok && !cityCache[c.city]) { drawPlan(c, []); $('cards').innerHTML = ''; st.groups = []; if (cityErr[c.city]) { $('e_clim').textContent = t('eCity'); } else { $('climSum').textContent = t('loadingCity'); loadCity(c.city); } return; }
  if (c.src === 'epw' && !epwData) { $('e_clim').textContent = (epwErr || t('needEpw')); c.ok = false; }
  drawPlan(c, []);
  if (!c.ok) { $('cards').innerHTML = ''; $('climSum').textContent = ''; st.groups = []; return; }
  var clim = getClimate(c); st.clim = clim;
  var cls = S.classify(clim.hours, { mode: c.src === 'manual' ? 'months' : c.cmode, thr: c.thr, occStart: c.occS, occEnd: c.occE, occMonths: c.occMonths, overMonths: c.overMonths });
  st.cls = cls;
  var nOver = 0, nOcc = 0; cls.flags.forEach(function (f, i) { if (f.occ && clim.tab[i].alt > 0) { nOcc++; if (f.over) nOver++; } });
  if (clim.epw) {
    var thrTxt = c.cmode === 'adaptive' ? t('thrAdapt') : t('thrFix', c.thr);
    $('climSum').textContent = t('clim', clim.name || clim.meta.city || (epwData && epwData.name), clim.meta.country, clim.loc.lat.toFixed(2), clim.loc.lon.toFixed(2), (clim.loc.tz >= 0 ? '+' : '') + clim.loc.tz, nOver, nOcc, thrTxt);
  } else $('climSum').textContent = t('climMan', c.lat, c.lon, (c.tz >= 0 ? '+' : '') + c.tz, nOver);
  var fl = S.facades(c.poly, c.north);
  if (!fl.length) { $('e_plan').textContent = t('eNoFac'); $('cards').innerHTML = ''; return; }
  var groups = c.circle ? circleGroups(c) : groupFacades(fl), win = { Hw: c.Hw, gap: c.gap, S: c.Sp };
  var prev = {}; st.groups.forEach(function (g) { prev[Math.round(g.az * 10)] = g; });
  groups.forEach(function (g) {
    g.floors = [];
    for (var fi = 0; fi < c.nfl; fi++) {
      var z = fi * c.fh + c.sill + c.Hw / 2, ob = c.obs[g.label] ? S.obsAngle(c.obs[g.label].h, c.obs[g.label].d, z) : 0;
      var Ef = S.entriesFor(clim.hours, clim.tab, cls, g.az, c.dniMin, ob);
      g.floors.push({ z: z, ob: ob, E: Ef, base: S.evalDevice(Ef, { type: 'none' }, win) });
    }
    if (c.floorSel === 'worst') { g.fi = 0; g.floors.forEach(function (f, k) { if (f.base.over0 >= g.floors[g.fi].base.over0 - 1e-9) g.fi = k; }); }
    else g.fi = Math.min(+c.floorSel, c.nfl - 1);
    g.E = g.floors[g.fi].E;
    g.opt = S.optimize(g.E, win, { target: c.tgt / 100, minRet: c.ret / 100 }, { Pmax: c.Pmax, Dvmax: c.Dmax });
    g.rec = { type: 'none', P: 0, Dv: 0, tilt: 0 };
    var p = prev[Math.round(g.az * 10)];
    g.dev = (p && p.edited) ? p.dev : Object.assign({}, g.rec); g.edited = !!(p && p.edited);
    g.pts = collectPoints(g, clim, cls, c);
  });
  var maxOver = 0; groups.forEach(function (g) { maxOver = Math.max(maxOver, g.opt.base.over0); });
  groups.forEach(function (g) {
    g.opt.needed = g.opt.base.over0 >= S.MIN_OVER && g.opt.base.over0 >= 0.1 * maxOver;
    g.rec = g.opt.needed ? g.opt.chosen.best.dev : { type: 'none', P: 0, Dv: 0, tilt: 0 };
    var p = prev[Math.round(g.az * 10)]; g.dev = (p && p.edited) ? p.dev : Object.assign({}, g.rec);
  });
  st.groups = groups; st.win = win;
  var tot = 0; groups.forEach(function (g) { tot += g.opt.base.over0; });
  $('globalWarn').hidden = tot > 0; $('globalWarn').textContent = t('warnNoSun');
  drawPlan(c, groups); renderCards();
}
function collectPoints(g, clim, cls, c) {
  var pts = [], k = 0, ob = g.floors[g.fi].ob;
  for (var i = 0; i < clim.hours.length; i++) {
    var f = cls.flags[i]; if (!f.occ || !f.over) continue; var s = clim.tab[i]; if (s.alt <= 0 || s.alt < ob || clim.hours[i].dni < c.dniMin) continue;
    var v = S.sunVsFacade(s.alt, s.az, g.az); if (!v.hit) continue; if ((k++ % 3) === 0) pts.push([s.alt, s.az]);
  }
  return pts;
}

/* ================= plan drawing ================= */
function drawPlan(c, groups) {
  var svg = $('planSvg'); if (!c.poly) { svg.innerHTML = ''; return; }
  var p = c.poly, xs = p.map(function (v) { return v[0]; }), ys = p.map(function (v) { return v[1]; });
  var minx = Math.min.apply(0, xs), maxx = Math.max.apply(0, xs), miny = Math.min.apply(0, ys), maxy = Math.max.apply(0, ys);
  var k = 190 / Math.max(maxx - minx, maxy - miny, 1), cx = 160 - (minx + maxx) / 2 * k, cy = 160 + (miny + maxy) / 2 * k;
  var X = function (x) { return cx + x * k; }, Y = function (y) { return cy - y * k; };
  var s = '<rect width="320" height="320" fill="#f8fbfd"/><polygon points="' + p.map(function (v) { return X(v[0]).toFixed(1) + ',' + Y(v[1]).toFixed(1); }).join(' ') + '" fill="#fff" stroke="#44525c" stroke-width="' + Math.max(4, Math.min(14, (c.tw || 0.25) * 2.2 * k)).toFixed(1) + '" stroke-linejoin="miter"/>';
  (c.circle ? circleArrows(c) : S.facades(p, c.north)).forEach(function (f) {
    var mx = (f.p1[0] + f.p2[0]) / 2, my = (f.p1[1] + f.p2[1]) / 2, ang = (f.az - c.north) * R, dx = Math.sin(ang), dy = Math.cos(ang);
    var x1 = X(mx), y1 = Y(my), x2 = x1 + dx * 26, y2 = y1 - dy * 26;
    s += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="#db8a22" stroke-width="2"/><text x="' + (x2 + dx * 12).toFixed(1) + '" y="' + (y2 - dy * 12 + 4).toFixed(1) + '" font-size="12" text-anchor="middle" fill="#16283b">' + f.label + '</text>';
  });
  var na = -c.north * R; s += '<g transform="translate(34,40)"><line x1="0" y1="0" x2="' + (Math.sin(na) * 22).toFixed(1) + '" y2="' + (-Math.cos(na) * 22).toFixed(1) + '" stroke="#a4262c" stroke-width="3"/><text x="' + (Math.sin(na) * 33).toFixed(1) + '" y="' + (-Math.cos(na) * 33 + 4).toFixed(1) + '" font-size="13" text-anchor="middle" fill="#a4262c">' + (ar ? 'ش' : 'N') + '</text></g>';
  svg.innerHTML = s;
}


/* ================= shapes, floors, obstructions ================= */
var LABELS8 = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
function circleGroups(c) { var out = [], arc = Math.PI * c.circle.dia / 8; for (var k = 0; k < 8; k++) out.push({ az: k * 45, label: LABELS8[k], edges: [], len: arc }); return out; }
function circleArrows(c) { var r = c.circle.dia / 2, out = []; for (var k = 0; k < 8; k++) { var a = k * 45, ang = (a - c.north) * R, pt = [r + r * Math.sin(ang), r + r * Math.cos(ang)]; out.push({ p1: pt, p2: pt, az: a, label: LABELS8[k] }); } return out; }
function updateShapeLabels() { var m = $('pmode').value; $('lrw').textContent = m === 'square' ? t('lSide') : m === 'circle' ? t('lDia') : t('rw'); }
function floorNameL(i, l) { var a = T.floorNames[l]; return a[i] || ('#' + (i + 1)); }
function buildFloorSel() {
  var n = Math.round(num('nfl')); if (!(n >= 1 && n <= 12)) n = 1; var cur = $('floorSel').value, h = '<option value="worst">' + t('floorWorst') + '</option>';
  for (var i = 0; i < n; i++) h += '<option value="' + i + '">' + floorNameL(i, ar ? 1 : 0) + '</option>';
  $('floorSel').innerHTML = h; $('floorSel').value = cur; if ($('floorSel').selectedIndex < 0) $('floorSel').value = 'worst';
}
function buildObs() {
  var h = '<table class="tbl"><tr><th data-i18n="obsDir"></th><th data-i18n="obsH"></th><th data-i18n="obsD"></th></tr>';
  LABELS8.forEach(function (L) { h += '<tr><th><span class="obl" data-l="' + L + '"></span></th><td><input id="obh_' + L + '" type="number" min="0" step="any" value="0" inputmode="decimal" aria-label="' + L + '"></td><td><input id="obd_' + L + '" type="number" min="0" step="any" value="" inputmode="decimal" aria-label="' + L + '"></td></tr>'; });
  $('obsTbl').innerHTML = h + '</table>';
}
function fillObsLabels() { $$('.obl').forEach(function (e) { e.textContent = T.dirs[ar ? 1 : 0][e.dataset.l]; }); }
function floorLine(g, lang) {
  var f = g.floors[g.fi]; var s = tf('floorLine', lang, floorNameL(g.fi, lang), f.z.toFixed(1), f.ob.toFixed(0));
  return st.cfg.circle ? s + ' — ' + T.curvedNote[lang] : s;
}
function floorTable(g, lang) {
  if (g.floors.length < 2 && g.floors[0].ob === 0) return '';
  var h = '<h3>' + T.floorTbl[lang] + '</h3><div class="scroll"><table class="tbl"><tr><th>' + T.fCol[lang] + '</th>', rows = ['', '', '', ''];
  g.floors.forEach(function (f, i) {
    var m = S.evalDevice(f.E, g.dev, st.win); h += '<th>' + floorNameL(i, lang) + '</th>';
    rows[0] += '<td>' + f.ob.toFixed(0) + '</td>'; rows[1] += '<td>' + f.base.over0.toFixed(1) + '</td>';
    rows[2] += '<td>' + (m.over0 > 0 ? pct(m.reduction) + '%' : '—') + '</td>'; rows[3] += '<td>' + (m.cool0 > 0 ? pct(m.retention) + '%' : '—') + '</td>';
  });
  return h + '</tr><tr><th>' + T.fObs[lang] + '</th>' + rows[0] + '</tr><tr><th>' + T.fBase[lang] + '</th>' + rows[1] + '</tr><tr><th>' + T.mRed[lang] + '</th>' + rows[2] + '</tr><tr><th>' + T.mRet[lang] + '</th>' + rows[3] + '</tr></table></div>';
}
function renderFloorTable(i) { var e = $('flr' + i); if (e) e.innerHTML = floorTable(st.groups[i], ar ? 1 : 0); }


/* ================= large-scale details: plan + section at the window ================= */
var DL = {
 pT: ['Plan at the window (horizontal section, looking down) — large scale', 'مسقط أفقي عند الشباك (قطاع أفقي، منظر علوي) — مقياس كبير'],
 sT: ['Section through the window centre — large scale', 'قطاع رأسي في منتصف الشباك — مقياس كبير'],
 out: ['OUTSIDE', 'الخارج'], inn: ['INSIDE', 'الداخل'], glass: ['Glass', 'الزجاج'], wall: ['Wall', 'الحائط'],
 ohAbove: ['Overhang above', 'كاسر أفقي (أعلى الشباك)'], ext: ['ext.', 'امتداد'], fin: ['Fin', 'زعنفة'], finB: ['Fin', 'زعنفة'],
 opening: ['Opening', 'الفتحة'], wallT: ['Wall', 'سمك الحائط'], proj: ['Projection', 'البروز'], depth: ['Depth', 'العمق'],
 ground: ['Ground level', 'منسوب الأرض'], ffl: ['FFL', 'منسوب الدور'], above: ['Floor above', 'أرضية الدور الأعلى'], sill: ['Sill', 'الجلسة'], head: ['Head', 'أعلى الشباك'],
 fH: ['Floor height', 'ارتفاع الدور'], wH: ['Window', 'الشباك'], gp: ['Gap', 'الفاصل'], lin: ['Above', 'أعلى الكاسر'], oh: ['Overhang', 'كاسر أفقي'],
 rOver: ['Overheated sun β={0}° → shades {1}% of the window', 'الشمس الحارة β={0}° → تظلل {1}% من الشباك'],
 rCool: ['Cool-period sun β={0}° → shades {1}%', 'شمس الفترة المعتدلة β={0}° → تظلل {1}%'],
 floorOf: ['{0}: FFL is {1} m above ground', '{0}: منسوب الدور {1} م فوق الأرض'],
 assume: ['Glass plane = facade plane; projections measured from it. Fins at both jambs (spacing = opening width). Schematic — thicknesses/frames not to scale.', 'مستوى الزجاج = مستوى الواجهة وتُقاس منه البروزات. الزعانف عند جانبي الفتحة (التباعد = عرض الفتحة). رسم تخطيطي — السماكات والإطارات غير مقيّسة.'],
 warnHead: ['Check: sill + window height reaches the floor slab above.', 'تنبيه: الجلسة + ارتفاع الشباك تصل إلى بلاطة الدور الأعلى.'],
 warnOh: ['Check: overhang level is above the sill of the floor above — it clashes with that window.', 'تنبيه: منسوب الكاسر الأعلى من جلسة شباك الدور الأعلى — يتعارض معه.'],
 scale: ['Scale bar', 'مقياس']
};
function dl(k, lang) { var s = DL[k][lang]; for (var i = 2; i < arguments.length; i++) s = s.replace('{' + (i - 2) + '}', arguments[i]); return s; }
var svgSeq = 0;
function xt(x, y, s, o) { o = o || {}; return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" font-size="' + (o.fs || 11) + '" text-anchor="' + (o.a || 'middle') + '" fill="' + (o.fill || '#16283b') + '"' + (o.b ? ' font-weight="700"' : '') + (o.rot ? ' transform="rotate(' + o.rot + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"' : '') + ' paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round">' + s + '</text>'; }
function xl(x1, y1, x2, y2, col, w, dash) { return '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="' + col + '" stroke-width="' + (w || 1) + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>'; }
function xr(x, y, w, h, fill, stroke, dash) { return '<rect x="' + Math.min(x, x + w).toFixed(1) + '" y="' + Math.min(y, y + h).toFixed(1) + '" width="' + Math.abs(w).toFixed(1) + '" height="' + Math.abs(h).toFixed(1) + '" fill="' + fill + '" stroke="' + (stroke || 'none') + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>'; }
function tick(x, y) { return xl(x - 4, y + 4, x + 4, y - 4, '#333', 1.2); }
function dimH(x1, x2, y, label) { return xl(x1, y, x2, y, '#333', 1) + tick(x1, y) + tick(x2, y) + xt((x1 + x2) / 2, y - 5, label, { fs: 10.5 }); }
function dimV(x, y1, y2, label, side) { return xl(x, y1, x, y2, '#333', 1) + tick(x, y1) + tick(x, y2) + xt(x + ((side || 1) > 0 ? 14 : -6), (y1 + y2) / 2, label, { fs: 10.5, rot: -90, a: 'middle' }); }
function m2(v) { return v.toFixed(2); }
function hatchDefs(id) { return '<defs><pattern id="' + id + '" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7L7 0" stroke="#6f7f8b" stroke-width="1"/></pattern><pattern id="' + id + 'g" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7L7 0M-1 1L1 -1M6 8L8 6" stroke="#9a8460" stroke-width="1"/></pattern></defs>'; }
function ofE(d) { return (d.type === 'overhang' || d.type === 'eggcrate') && d.P > 0; }
function ofF(d) { return (d.type === 'fins' || d.type === 'eggcrate') && d.Dv > 0; }

function detailPlan(g, lang) {
  var c = st.cfg, d = g.dev, Ww = c.Sp, tw = c.tw, W = 560, H = 350, id = 'hp' + (++svgSeq);
  var hasO = ofE(d), hasF = ofF(d), ph = (d.tilt || 0) * R, fx = hasF ? d.Dv * Math.sin(ph) : 0, fy = hasF ? d.Dv * Math.cos(ph) : 0;
  var ext = hasO ? S.sideExtension(g.E, d.P) : 0;
  var xmin = Math.min(-0.45, -ext - 0.15, Math.min(0, fx) - 0.15), xmax = Math.max(Ww + 0.45, Ww + ext + 0.15, Ww + Math.max(0, fx) + 0.15);
  var ytop = Math.max(hasO ? d.P : 0, fy, 0.35) + 0.4, ybot = -tw - 0.6;
  var s = Math.min((W - 150) / (xmax - xmin), (H - 80) / (ytop - ybot), 300), X0 = 58, Y0 = 42;
  var X = function (x) { return X0 + (x - xmin) * s; }, Y = function (y) { return Y0 + (ytop - y) * s; };
  var o = '<svg class="fig det" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + dl('pT', lang) + '" style="width:100%;height:auto;max-width:600px;background:#fff;border:1px solid #d5dfe6;direction:ltr">' + hatchDefs(id);
  o += xt(10, 16, dl('pT', lang).split(' — ')[0], { a: 'start', b: 1, fs: 12 }) + xt(10, 31, tf('facade', lang, T.dirs[lang][g.label]) + ' — ' + g.az.toFixed(1) + '°', { a: 'start', fs: 11 });
  // walls (cut, hatched) either side of the opening
  var wl = 36, wr = W - 80;
  o += xr(wl, Y(0), X(0) - wl, tw * s, 'url(#' + id + ')', '#333') + xr(X(Ww), Y(0), wr - X(Ww), tw * s, 'url(#' + id + ')', '#333');
  o += xt((wl + X(0)) / 2 + 6, Y(-tw / 2) + 4, dl('wall', lang), { fs: 10 });
  // overhang above (dashed, plan outline)
  if (hasO) {
    o += xr(X(-ext), Y(d.P), (Ww + 2 * ext) * s, d.P * s, 'rgba(219,138,34,.14)', '#db8a22', '5 3');
    o += xt(X(-ext) + 6, Y(d.P) + 13, dl('ohAbove', lang), { a: 'start', fs: 10.5, fill: '#8a5200' });
  }
  // glass: two thin lines at the facade plane
  o += xl(X(0), Y(0), X(Ww), Y(0), '#1f78b4', 2.2) + xl(X(0), Y(-0.03), X(Ww), Y(-0.03), '#1f78b4', 2.2);
  o += xt(X(Ww / 2), Y(-tw / 2) + 4, dl('glass', lang), { fs: 11, fill: '#1f78b4' });
  // vertical fins at both jambs (tilt = rotation from the facade normal, + clockwise = to the right in this view)
  if (hasF) {
    [0, Ww].forEach(function (xi) {
      var px = Math.cos(ph) * 0.025, py = -Math.sin(ph) * 0.025, x1 = xi + fx, y1 = fy;
      o += '<polygon points="' + [[xi - px, -py], [xi + px, py], [x1 + px, y1 + py], [x1 - px, y1 - py]].map(function (p) { return X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1); }).join(' ') + '" fill="#4a5b68" stroke="#222" stroke-width="1"/>';
    });
    var xi2 = Ww, tx = X(xi2 + fx) + 8, ty = Y(fy) - 4;
    o += xt(tx, ty, dl('fin', lang) + ' ' + dl('depth', lang) + ' ' + m2(d.Dv), { a: 'start', fs: 10.5 });
    if (Math.abs(d.tilt || 0) > 0.5) {
      var r = Math.min(0.4, d.Dv * 0.6), a1 = [X(0), Y(r)], a2 = [X(r * Math.sin(ph)), Y(r * Math.cos(ph))];
      o += xl(X(0), Y(0), X(0), Y(Math.min(d.Dv, 0.7)), '#888', 1, '3 3') + '<path d="M' + a1[0].toFixed(1) + ' ' + a1[1].toFixed(1) + ' A' + (r * s).toFixed(1) + ' ' + (r * s).toFixed(1) + ' 0 0 ' + (ph > 0 ? 1 : 0) + ' ' + a2[0].toFixed(1) + ' ' + a2[1].toFixed(1) + '" fill="none" stroke="#a4262c" stroke-width="1.4"/>' +
        xt(X(0) + (ph > 0 ? 1 : -1) * (r * s * 0.5 + 12), Y(r * 1.35), 'φ ' + Math.abs(d.tilt) + '°', { fs: 10.5, fill: '#a4262c' });
    }
    o += xt(X(0), Y(0) + 12, '', {});
  }
  // overall dimensions
  o += dimH(X(0), X(Ww), Y(-tw) + 24, dl('opening', lang) + ' ' + m2(Ww));
  if (hasO && ext > 0.02) o += dimH(X(-ext), X(0), Y(-tw) + 24, dl('ext', lang) + ' ' + m2(ext)) + dimH(X(Ww), X(Ww + ext), Y(-tw) + 24, dl('ext', lang) + ' ' + m2(ext));
  o += dimV(X(0) - 22, Y(0), Y(-tw), m2(tw), -1);
  var xrDim = W - 52;
  if (hasO) o += dimV(xrDim, Y(0), Y(d.P), dl('proj', lang) + ' ' + m2(d.P), 1);
  // orientation and scale bar
  o += xt(W - 10, 16, '▲ ' + dl('out', lang), { a: 'end', b: 1, fs: 11 }) + xt(W - 10, H - 28, '▼ ' + dl('inn', lang), { a: 'end', b: 1, fs: 11 });
  o += xl(14, H - 14, 14 + 0.5 * s, H - 14, '#222', 3) + xt(14 + 0.25 * s, H - 20, '0.5 m', { fs: 10 });
  return o + '</svg>';
}

function detailSection(g, lang) {
  var c = st.cfg, d = g.dev, tw = c.tw, fh = c.fh, sill = c.sill, Hw = c.Hw, gap = c.gap, W = 560, H = 500, id = 'hs' + (++svgSeq);
  var hasO = ofE(d), hasF = ofF(d), ph = (d.tilt || 0) * R, finD = hasF ? d.Dv * Math.cos(ph) : 0, zo = sill + Hw + gap, oh = 0.08, slab = 0.2;
  var xmin = -tw - 1.5, xmax = Math.max(hasO ? d.P : 0, finD, 0.35) + 1.35, zbot = -0.5, ztop = fh + 0.45;
  var s = Math.min((W - 60) / (xmax - xmin), (H - 74 - 34) / (ztop - zbot), 220), X0 = 30, Z0 = 74;
  var X = function (x) { return X0 + (x - xmin) * s; }, Z = function (z) { return Z0 + (ztop - z) * s; };
  var o = '<svg class="fig det" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + dl('sT', lang) + '" style="width:100%;height:auto;max-width:600px;background:#fff;border:1px solid #d5dfe6;direction:ltr">' + hatchDefs(id);
  o += xt(10, 16, dl('sT', lang).split(' — ')[0], { a: 'start', b: 1, fs: 12 }) + xt(10, 31, tf('facade', lang, T.dirs[lang][g.label]) + ' — ' + floorNameL(g.fi, lang), { a: 'start', fs: 11 });
  // slabs (interior side) and wall with the window opening cut out
  o += xr(X(-tw - 0.5), Z(0), (tw + 0.5) * s, slab * s, 'url(#' + id + ')', '#333') + xr(X(-tw - 0.5), Z(fh), (tw + 0.5) * s, slab * s, 'url(#' + id + ')', '#333');
  o += xr(X(-tw), Z(sill), tw * s, (sill + slab) * s, 'url(#' + id + ')', '#333');
  o += xr(X(-tw), Z(fh + 0.3), tw * s, (fh + 0.3 - (sill + Hw)) * s, 'url(#' + id + ')', '#333');
  // ground (only when the design floor is the ground floor; ground assumed at FFL)
  if (g.fi === 0) { o += xr(X(0), Z(0), (xmax - 0) * s - 6, 0.5 * s, 'url(#' + id + 'g)', '#7a6a4a') + xt(X(xmax) - 12, Z(-0.3), dl('ground', lang), { a: 'end', fs: 10, fill: '#6b5a3a' }); }
  // glass: two lines
  o += xl(X(0), Z(sill), X(0), Z(sill + Hw), '#1f78b4', 2.4) + xl(X(-0.03), Z(sill), X(-0.03), Z(sill + Hw), '#1f78b4', 2.4) + xt(X(-0.03) - 6, Z(sill + Hw / 2), dl('glass', lang), { a: 'end', fs: 10.5, fill: '#1f78b4' });
  // vertical fin seen beyond the section plane
  if (hasF) {
    var z1 = sill - 0.1, z2 = hasO ? zo + oh : sill + Hw + 0.25;
    o += xr(X(0), Z(z2), finD * s, (z2 - z1) * s, 'rgba(90,110,125,.22)', '#4a5b68', '5 3') + xt(X(0) + 3, Z(z1) - 5, dl('finB', lang) + ' ' + m2(d.Dv), { a: 'start', fs: 9.5 });
  }
  // overhang slab + gap
  if (hasO) {
    if (gap > 0.005) o += xl(X(0), Z(sill + Hw), X(0), Z(zo), '#8a5200', 1.2, '2 2');
    o += xr(X(0), Z(zo + oh), d.P * s, oh * s, '#db8a22', '#8a5200') ;
    // design sun rays through the overhang tip (typical energy-weighted profile angles)
    var ta = S.typicalAngles(g.E), leg = 0;
    [['overProfile', '#c42828', 'rOver'], ['coolProfile', '#1f78b4', 'rCool']].forEach(function (r) {
      var b = ta[r[0]]; if (b == null) return;
      var drop = d.P * Math.tan(b * R), zEnd = Math.max(zo - drop, sill - 0.35), frac = Math.max(0, Math.min(1, (drop - gap) / Hw));
      o += xl(X(d.P), Z(zo), X(0), Z(zEnd), r[1], 1.6, '6 3') + '<circle cx="' + X(d.P).toFixed(1) + '" cy="' + Z(zo).toFixed(1) + '" r="2.5" fill="' + r[1] + '"/>';
      o += xr(10, 46 + leg * 15 - 2, 14, 3, r[1]) + xt(30, 46 + leg * 15 + 3, dl(r[2], lang, b.toFixed(0), pct(frac)), { a: 'start', fs: 10, fill: r[1] }); leg++;
    });
  }
  // level marks on the interior side
  var lv = function (z, label) { return xl(X(xmin), Z(z), X(-tw), Z(z), '#a9b6bf', 1, '2 3') + xt(X(xmin) + 2, Z(z) - 3, (z >= 0 ? '+' : '') + z.toFixed(2) + ' ' + label, { a: 'start', fs: 9.5 }); };
  o += lv(0, dl('ffl', lang)) + lv(sill, dl('sill', lang)) + lv(sill + Hw, dl('head', lang)) + lv(fh, dl('above', lang));
  // dimension chains on the outside
  var xc = Math.max(hasO ? d.P : 0, finD, 0.3) + 0.3, xo = xc + 0.38;
  o += dimV(X(xc), Z(0), Z(sill), m2(sill) + ' ' + dl('sill', lang), 1) + dimV(X(xc), Z(sill), Z(sill + Hw), m2(Hw) + ' ' + dl('wH', lang), 1);
  if (gap > 0.005 && hasO) o += dimV(X(xc), Z(sill + Hw), Z(zo), m2(gap), 1);
  o += dimV(X(xc), Z(hasO ? zo : sill + Hw), Z(fh), m2(fh - (hasO ? zo : sill + Hw)), 1);
  o += dimV(X(xo), Z(0), Z(fh), m2(fh) + ' ' + dl('fH', lang), 1);
  if (hasO) o += dimH(X(0), X(d.P), Z(zo + oh) - 12, 'P ' + m2(d.P));
  if (hasF) o += dimH(X(0), X(finD), Z(sill - 0.1) + 18, dl('depth', lang) + ' ' + m2(finD));
  o += dimH(X(-tw), X(0), Z(-0.42), m2(tw));
  if (g.fi > 0) o += xt(W - 10, H - 28, dl('floorOf', lang, floorNameL(g.fi, lang), (g.fi * fh).toFixed(2)), { a: 'end', fs: 10 });
  o += xt(W - 10, 16, '→ ' + dl('out', lang), { a: 'end', b: 1, fs: 11 }) + xt(X(xmin) + 4, 16 + 0, '', {});
  o += xl(14, H - 14, 14 + 0.5 * s, H - 14, '#222', 3) + xt(14 + 0.25 * s, H - 20, '0.5 m', { fs: 10 });
  return o + '</svg>';
}
function detailNotes(g, lang) {
  var c = st.cfg, d = g.dev, w = [];
  if (c.sill + c.Hw > c.fh - 0.2) w.push(dl('warnHead', lang));
  if (ofE(d) && c.sill + c.Hw + c.gap + 0.08 > c.fh + c.sill) w.push(dl('warnOh', lang));
  return (w.length ? '<p class="note">' + w.join(' ') + '</p>' : '') + '<p class="small">' + dl('assume', lang) + '</p>';
}
function renderDetails(i) { var g = st.groups[i], lang = ar ? 1 : 0; $('dpl' + i).innerHTML = detailPlan(g, lang); $('dsc' + i).innerHTML = detailSection(g, lang); $('dnt' + i).innerHTML = detailNotes(g, lang); }

/* ================= cards ================= */
function devText(dev, lang, g) {
  var Sp = st.win.S;
  if (dev.type === 'none') return tl('tNone', lang);
  var tilt = dev.tilt || 0, tdesc = tilt === 0 ? tl('tiltZero', lang) : tilt > 0 ? tl('tiltCw', lang) : tl('tiltCcw', lang);
  if (dev.type === 'overhang') return tf('recOver', lang, dev.P.toFixed(2), st.win.gap, g ? S.sideExtension(g.E, dev.P).toFixed(2) : '—');
  if (dev.type === 'fins') return tf('recFins', lang, dev.Dv.toFixed(2), Sp, Math.abs(tilt), tdesc);
  return tf('recEgg', lang, dev.P.toFixed(2), dev.Dv.toFixed(2), Sp, Math.abs(tilt), tdesc);
}
function recSentence(g, lang) {
  if (!g.opt.needed) return tf('recNone', lang, g.opt.base.over0.toFixed(1));
  var b = g.opt.chosen.best, c = st.cfg, m = b.m;
  var a = devText(b.dev, lang, g);
  return a + ' ' + (g.opt.chosen.met ? tf('recMet', lang, pct(m.reduction), pct(m.retention), c.tgt, c.ret) : tf('recUnmet', lang, pct(m.reduction), pct(m.retention), c.tgt));
}
function hsaTable(g, lang) {
  var loc = st.clim.loc, dts = [[6, 21], [3, 21], [12, 21]], hrs = [8, 9, 10, 11, 12, 13, 14, 15, 16], h = '<table class="tbl"><tr><th></th>' + hrs.map(function (x) { return '<th>' + pad(x) + ':00</th>'; }).join('') + '</tr>';
  dts.forEach(function (d, i) {
    h += '<tr><th>' + T.dates[lang][i] + '</th>';
    hrs.forEach(function (hr) {
      var s = Sun.solarPosition(loc.lat, loc.lon, loc.year, d[0], d[1], hr, loc.tz), v = S.sunVsFacade(s.alt, s.az, g.az);
      h += '<td>' + (v.hit ? f0(v.h) + ' / ' + f0(v.profile) : '—') + '</td>';
    });
    h += '</tr>';
  });
  return h + '</table>';
}
function curveSvg(g, lang) {
  var cv = g.opt.curve, W = 300, H = 150, pad = 28, maxP = cv[cv.length - 1].P;
  var x = function (P) { return pad + P / maxP * (W - pad - 8); }, y = function (v) { return H - 20 - v * (H - 34); };
  var l1 = cv.map(function (c) { return x(c.P).toFixed(1) + ',' + y(c.reduction).toFixed(1); }).join(' '), l2 = cv.map(function (c) { return x(c.P).toFixed(1) + ',' + y(c.retention).toFixed(1); }).join(' ');
  var s = '<svg class="fig" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + tl('curveTitle', lang) + '" style="max-width:340px"><rect width="' + W + '" height="' + H + '" fill="#fff"/>';
  [0, .5, 1].forEach(function (v) { s += '<line x1="' + pad + '" x2="' + (W - 8) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#e1e8ed"/><text x="' + (pad - 4) + '" y="' + (y(v) + 4) + '" font-size="9" text-anchor="end">' + pct(v) + '</text>'; });
  s += '<polyline fill="none" stroke="#db8a22" stroke-width="2" points="' + l1 + '"/><polyline fill="none" stroke="#176a83" stroke-width="2" points="' + l2 + '"/>';
  s += '<text x="' + (W / 2) + '" y="' + (H - 4) + '" font-size="9" text-anchor="middle">P (m) 0 → ' + maxP + '</text><text x="' + pad + '" y="10" font-size="9" fill="#db8a22">— ' + tl('curveRed', lang) + '</text><text x="' + (W - 8) + '" y="10" font-size="9" fill="#176a83" text-anchor="end">— ' + tl('curveRet', lang) + '</text></svg>';
  return s;
}
function renderCards() {
  var host = $('cards'), h = '';
  st.groups.forEach(function (g, i) {
    var lab = T.dirs[ar ? 1 : 0][g.label];
    h += '<article class="card" id="card' + i + '"><h3>' + t('facade', lab) + '</h3><p class="small">' + t('facInfo', g.az.toFixed(1), g.edges.join(', ') || '—', g.len.toFixed(1)) + '</p><p class="small">' + floorLine(g, ar ? 1 : 0) + '</p>' +
      '<div class="rec" id="rec' + i + '"></div>' +
      '<div class="grid"><div><label for="ty' + i + '">' + t('ctl') + '</label><select id="ty' + i + '" data-i="' + i + '"><option value="none">' + t('tNone') + '</option><option value="overhang">' + t('tOver') + '</option><option value="fins">' + t('tFins') + '</option><option value="eggcrate">' + t('tEgg') + '</option></select></div>' +
      '<div><label for="P' + i + '">' + t('cP') + '</label><input id="P' + i + '" type="number" step="0.05" min="0" data-i="' + i + '"></div>' +
      '<div><label for="D' + i + '">' + t('cD') + '</label><input id="D' + i + '" type="number" step="0.05" min="0" data-i="' + i + '"></div>' +
      '<div><label for="T' + i + '">' + t('cT') + '</label><input id="T' + i + '" type="number" step="5" min="-80" max="80" data-i="' + i + '"></div></div>' +
      '<p><button class="btn alt" type="button" data-apply="' + i + '">' + t('apply') + '</button></p>' +
      '<div class="grid" id="met' + i + '" style="margin-top:8px"></div><div id="flr' + i + '"></div>' +
      '<h4 style="margin:12px 0 4px">' + t('detT') + '</h4><div class="two"><div id="dpl' + i + '"></div><div id="dsc' + i + '"></div></div><div id="dnt' + i + '"></div>' +
      '<div class="two" style="margin-top:12px"><div><h3>' + t('maskTitle') + '</h3><canvas id="cv' + i + '" width="360" height="360" role="img" aria-label="' + t('maskTitle') + '"></canvas><p class="small">' + t('maskNote') + '</p></div>' +
      '<div>' + (g.opt.needed ? '<h3>' + t('curveTitle') + '</h3>' + curveSvg(g, ar ? 1 : 0) : '') + '<h3>' + t('hsaTitle') + '</h3><div class="scroll">' + hsaTable(g, ar ? 1 : 0) + '</div><p class="small">' + t('hsaNote') + '</p></div></div></article>';
  });
  host.innerHTML = h;
  st.groups.forEach(function (g, i) { syncControls(i); updateCard(i); });
}
function syncControls(i) {
  var d = st.groups[i].dev; $('ty' + i).value = d.type; $('P' + i).value = d.P; $('D' + i).value = d.Dv; $('T' + i).value = d.tilt || 0;
  $('P' + i).disabled = !(d.type === 'overhang' || d.type === 'eggcrate'); $('D' + i).disabled = $('T' + i).disabled = !(d.type === 'fins' || d.type === 'eggcrate');
}
function updateCard(i) {
  var g = st.groups[i], m = S.evalDevice(g.E, g.dev, st.win), rec = $('rec' + i);
  rec.className = 'rec' + (g.opt.needed && !g.opt.chosen.met ? ' unmet' : '');
  rec.textContent = recSentence(g, ar ? 1 : 0) + (g.edited ? ' ' + t('custom') : '');
  var good = m.reduction * 100 >= st.cfg.tgt, ext = (g.dev.type === 'overhang' || g.dev.type === 'eggcrate') ? S.sideExtension(g.E, g.dev.P).toFixed(2) + ' m' : '—';
  $('met' + i).innerHTML =
    '<div class="metric"><span>' + t('mBase') + '</span><b>' + m.over0.toFixed(1) + ' <small>' + t('kwh') + '</small></b></div>' +
    '<div class="metric"><span>' + t('mWith') + '</span><b>' + m.over1.toFixed(1) + ' <small>' + t('kwh') + '</small></b></div>' +
    '<div class="metric ' + (m.over0 > 0 ? (good ? 'good' : 'bad') : '') + '"><span>' + t('mRed') + '</span><b>' + (m.over0 > 0 ? pct(m.reduction) + '%' : '—') + '</b></div>' +
    '<div class="metric ' + (m.cool0 > 0 && m.retention * 100 >= st.cfg.ret ? 'good' : '') + '"><span>' + t('mRet') + '</span><b>' + (m.cool0 > 0 ? pct(m.retention) + '%' : '—') + '</b></div>' +
    '<div class="metric"><span>' + t('mExt') + '</span><b>' + ext + '</b></div>';
  g.m = m; drawMask($('cv' + i), g); renderFloorTable(i); renderDetails(i);
}
function onCtl(i) {
  var g = st.groups[i], d = g.dev;
  d.type = $('ty' + i).value; d.P = Math.max(0, num('P' + i) || 0); d.Dv = Math.max(0, num('D' + i) || 0); d.tilt = Math.max(-80, Math.min(80, num('T' + i) || 0));
  g.edited = true; syncControls(i); updateCard(i);
}
$('cards').addEventListener('input', function (e) { if (e.target.dataset.i != null) onCtl(+e.target.dataset.i); });
$('cards').addEventListener('change', function (e) { if (e.target.dataset.i != null) onCtl(+e.target.dataset.i); });
$('cards').addEventListener('click', function (e) { var b = e.target.closest('[data-apply]'); if (!b) return; var i = +b.dataset.apply, g = st.groups[i]; g.dev = Object.assign({}, g.rec); g.edited = false; syncControls(i); updateCard(i); });

/* ================= shading mask / sun path ================= */
function drawMask(cv, g) {
  var ctx = cv.getContext('2d'), W = cv.width, ob = g.floors[g.fi].ob, cx = W / 2, cy = W / 2, Rr = W / 2 - 26, win = st.win, dev = g.dev, loc = st.clim.loc;
  var img = ctx.createImageData(W, W), px = img.data;
  for (var y = 0; y < W; y++) for (var x = 0; x < W; x++) {
    var dx = x - cx, dy = y - cy, r = Math.sqrt(dx * dx + dy * dy), o = (y * W + x) * 4;
    if (r > Rr) { px[o] = px[o + 1] = px[o + 2] = 255; px[o + 3] = 255; continue; }
    var alt = 90 - r / Rr * 90, az = (Math.atan2(dx, -dy) / R + 360) % 360, v = S.sunVsFacade(alt, az, g.az);
    var rr = 248, gg = 251, bb = 253;
    if (!v.hit) { var hatch = ((x + y) % 8) < 2; rr = gg = bb = hatch ? 214 : 233; }
    else if (alt < ob) { rr = 222; gg = 200; bb = 170; }
    else { var s = S.fractions(v, dev, win).sunlit, a = 0.6 * (1 - s); rr = Math.round(rr * (1 - a) + 23 * a); gg = Math.round(gg * (1 - a) + 106 * a); bb = Math.round(bb * (1 - a) + 131 * a); }
    px[o] = rr; px[o + 1] = gg; px[o + 2] = bb; px[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0); ctx.font = '12px system-ui,Arial'; ctx.fillStyle = '#16283b'; ctx.strokeStyle = '#8aa0ad'; ctx.lineWidth = 1;
  [0, 30, 60].forEach(function (a) { ctx.beginPath(); ctx.arc(cx, cy, (90 - a) / 90 * Rr, 0, 7); ctx.stroke(); });
  var dirs = ar ? ['ش', 'شرق', 'ج', 'غرب'] : ['N', 'E', 'S', 'W']; ctx.textAlign = 'center';
  ctx.fillText(dirs[0], cx, 14); ctx.fillText(dirs[2], cx, W - 6); ctx.fillText(dirs[1], W - 14, cy + 4); ctx.fillText(dirs[3], 14, cy + 4);
  // facade normal arrow
  var fa = g.az * R; ctx.strokeStyle = '#db8a22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(fa) * Rr * 0.9, cy - Math.cos(fa) * Rr * 0.9); ctx.stroke();
  // overheated points
  ctx.fillStyle = 'rgba(196,40,40,.55)'; g.pts.forEach(function (p) { var rr2 = (90 - p[0]) / 90 * Rr, a2 = p[1] * R; ctx.fillRect(cx + Math.sin(a2) * rr2 - 1, cy - Math.cos(a2) * rr2 - 1, 2, 2); });
  // sun-path curves
  [[12, 21, '#2b6cb0', 'Dec'], [3, 21, '#2f855a', 'Mar/Sep'], [6, 21, '#b7791f', 'Jun']].forEach(function (d) {
    ctx.strokeStyle = d[2]; ctx.lineWidth = 1.6; ctx.beginPath(); var started = false;
    for (var hr = 0; hr <= 24; hr += 0.1) { var s2 = Sun.solarPosition(loc.lat, loc.lon, loc.year, d[0], d[1], hr, loc.tz); if (s2.alt <= 0) { started = false; continue; } var rr3 = (90 - s2.alt) / 90 * Rr, a3 = s2.az * R, X = cx + Math.sin(a3) * rr3, Y = cy - Math.cos(a3) * rr3; if (!started) { ctx.moveTo(X, Y); started = true; } else ctx.lineTo(X, Y); }
    ctx.stroke(); ctx.fillStyle = d[2];
    for (var h2 = 6; h2 <= 18; h2 += 2) { var s3 = Sun.solarPosition(loc.lat, loc.lon, loc.year, d[0], d[1], h2, loc.tz); if (s3.alt > 0) { var r4 = (90 - s3.alt) / 90 * Rr, a4 = s3.az * R, X2 = cx + Math.sin(a4) * r4, Y2 = cy - Math.cos(a4) * r4; ctx.beginPath(); ctx.arc(X2, Y2, 2.5, 0, 7); ctx.fill(); if (d[3] === 'Jun' || d[3] === 'Dec') ctx.fillText(h2, X2 + 8, Y2 - 3); } }
  });
}

/* ================= report ================= */
function reportHTML(lang) {
  var c = st.cfg, clim = st.clim, L = function (k) { return T[k][lang]; };
  var dir = lang ? 'rtl' : 'ltr', h = '<section class="rpt" dir="' + dir + '" lang="' + (lang ? 'ar' : 'en') + '" style="text-align:' + (lang ? 'right' : 'left') + '">';
  h += '<h1>' + L('rTitle') + '</h1><p>' + L('rDate') + ': ' + new Date().toISOString().slice(0, 10) + '</p>';
  h += '<h2>' + L('rProj') + '</h2><div class="box"><b>' + L('rPlanLbl') + ':</b> ' + (c.poly.length === 4 && $('pmode').value === 'rect' ? num('rw') + ' × ' + num('rd') + ' m' : c.poly.length + ' vertices') + ' • ' + L('north') + ': ' + c.north + '°</div>';
  var locTxt = clim.epw ? (clim.meta.city + ', ' + clim.meta.country + ' — ' + clim.loc.lat.toFixed(2) + '°, ' + clim.loc.lon.toFixed(2) + '°, UTC' + (clim.loc.tz >= 0 ? '+' : '') + clim.loc.tz) : ('lat ' + c.lat + '° lon ' + c.lon + '° UTC' + (c.tz >= 0 ? '+' : '') + c.tz + ' (clear sky)');
  h += '<div class="box"><b>' + L('csrc') + ':</b> ' + locTxt + '<br><b>' + L('rCrit') + ':</b> ' + (c.src === 'manual' ? c.overMonths.map(function (v, i) { return v ? T.months[lang][i] : null; }).filter(Boolean).join(', ') : (c.cmode === 'adaptive' ? L('thrAdapt') : tf('thrFix', lang, c.thr))) +
    '<br><b>' + L('rOcc') + ':</b> ' + c.occS + '–' + c.occE + ' h; ' + c.occMonths.map(function (v, i) { return v ? T.months[lang][i] : null; }).filter(Boolean).join(', ') +
    '<br><b>' + L('rWin') + ':</b> ' + L('Hw') + ' ' + c.Hw + '; ' + L('gap') + ' ' + c.gap + '; ' + L('Sp') + ' ' + c.Sp + '; ' + L('tgt') + ' ' + c.tgt + '; ' + L('ret') + ' ' + c.ret + '</div>';
  h += '<div class="box"><b>' + L('s3b') + ':</b> ' + c.nfl + ' × ' + c.fh + ' m; ' + L('sill') + ' ' + c.sill + ' m; ' + L('floorSel') + ': ' + (c.floorSel === 'worst' ? L('floorWorst') : floorNameL(+c.floorSel, lang)) + '</div>';
  h += '<h2>' + L('rRes') + '</h2><table><tr><th>' + L('rFac') + '</th><th>°</th><th>' + L('rDev') + '</th><th>' + L('mBase') + ' (' + L('kwh') + ')</th><th>' + L('mRed') + '</th><th>' + L('mRet') + '</th></tr>';
  st.groups.forEach(function (g) {
    var m = S.evalDevice(g.E, g.dev, st.win);
    h += '<tr><td>' + T.dirs[lang][g.label] + '</td><td>' + g.az.toFixed(1) + '</td><td style="text-align:' + (lang ? 'right' : 'left') + '">' + devText(g.dev, lang, g) + (g.edited ? ' *' : '') + '</td><td>' + m.over0.toFixed(1) + '</td><td>' + (m.over0 > 0 ? pct(m.reduction) + '%' : '—') + '</td><td>' + (m.cool0 > 0 ? pct(m.retention) + '%' : '—') + '</td></tr>';
  });
  h += '</table>';
  st.groups.forEach(function (g) {
    h += '<div class="fig"><h3>' + tf('facade', lang, T.dirs[lang][g.label]) + ' — ' + g.az.toFixed(1) + '°</h3><p>' + recSentence(g, lang) + '</p><p>' + floorLine(g, lang) + '</p><div class="fig">' + detailPlan(g, lang) + detailSection(g, lang) + '</div>' + floorTable(g, lang) + hsaTable(g, lang) + '<img alt="" src="' + $('cv' + st.groups.indexOf(g)).toDataURL('image/png') + '"> ' + (g.opt.needed ? curveSvg(g, lang) : '') + '</div>';
  });
  h += '<h2>' + L('rLim') + '</h2><div style="font-size:9.5pt">' + T.methodHtml[lang] + '</div></section>';
  return h;
}
function doPrint(both) {
  if (!st.groups.length || !st.cfg || !st.cfg.ok) return;
  $('report').innerHTML = both ? reportHTML(0) + reportHTML(1) : reportHTML(ar ? 1 : 0);
  window.print();
}
$('prCur').addEventListener('click', function () { doPrint(false); });
$('prBoth').addEventListener('click', function () { doPrint(true); });

/* ================= language & wiring ================= */
function applyLang() {
  if (!EMB) { document.documentElement.lang = ar ? 'ar' : 'en'; document.documentElement.dir = ar ? 'rtl' : 'ltr'; }
  $$('[data-i18n]').forEach(function (e) { var v = T[e.dataset.i18n]; if (v) e.textContent = v[ar ? 1 : 0]; });
  if (!EMB) { document.title = T.title[ar ? 1 : 0]; $('lang').textContent = ar ? 'English' : 'العربية'; }
  $('method').innerHTML = T.methodHtml[ar ? 1 : 0]; $('appB').innerHTML = T.appBHtml[ar ? 1 : 0]; $('appD').innerHTML = T.appDHtml[ar ? 1 : 0]; buildCities(); fillMonthNames(); fillObsLabels(); buildFloorSel(); updateShapeLabels(); recompute();
}
if (EMB) document.addEventListener('langchange', function () { ar = document.documentElement.dataset.lang === 'ar'; applyLang(); });
if ($('lang')) $('lang').addEventListener('click', function () { ar = !ar; try { localStorage.setItem('shade-lang', ar ? 'ar' : 'en'); } catch (e) {} applyLang(); });
function toggles() {
  var pm = $('pmode').value, isPoly = pm === 'poly'; $('rectBox').hidden = isPoly; $('polyBox').hidden = !isPoly;
  $('rdBox').hidden = !(pm === 'rect' || pm === 'L' || pm === 'U' || pm === 'H'); $('rtBox').hidden = !(pm === 'L' || pm === 'U' || pm === 'H'); updateShapeLabels();
  var cv = $('csrc').value, man = cv === 'manual'; $('manBox').hidden = !man; $('epwBox').hidden = cv !== 'epw'; $('critBox').hidden = man;
  $('thrBox').hidden = $('cmode').value === 'adaptive';
}
buildObs(); $('nfl').addEventListener('change', buildFloorSel); $('nfl').addEventListener('input', buildFloorSel);
['pmode', 'csrc', 'cmode'].forEach(function (id) { $(id).addEventListener('change', toggles); });
$$('input:not([type=file]):not(#cards input),select:not(#cards select),textarea').forEach(function (e) {
  if (e.closest('#cards')) return; e.addEventListener('input', schedule); e.addEventListener('change', schedule);
});
buildMonths(); $$('.om,.cm').forEach(function (e) { e.addEventListener('change', schedule); });
toggles(); applyLang();
window.__ShadeApp = { st: st, recompute: recompute };
})();
