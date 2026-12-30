/* Visitor statistics: reports interested visits to GoatCounter and shows the side panel (numbers from stats.json). */
(function () {
  "use strict";
  var me = document.currentScript;
  var dataUrl = new URL("../stats.json", me.src).href;
  var siteUrl = new URL("../", me.src).href;

  // ---- interested visitors: downloads, citations, links to papers and profiles, e-mail, videos ----
  var RESEARCH = /(^|\.)(doi\.org|scholar\.google\.com|orcid\.org|researchgate\.net|academia\.edu|scopus\.com|webofscience\.com|linkedin\.com)$/;
  function kindOf(t) {
    if (t.closest(".cite-copy")) return "cite";
    if (t.closest(".vthumb[data-yt]")) return "video";
    var a = t.closest("a[href]");
    if (!a) return "";
    if (a.protocol === "mailto:") return "contact";
    if (a.hasAttribute("download") || /\.(pdf|ris|bib|dxf|pptx?|docx?|xlsx?|zip)$/i.test(a.pathname)) return "download";
    if (/(^|\.)(youtube\.com|youtu\.be)$/.test(a.hostname)) return "video";
    return RESEARCH.test(a.hostname) ? "research" : "";
  }
  function onUse(e) {
    if (e.type === "auxclick" && e.button !== 1) return;
    var kind = e.target.closest && kindOf(e.target), gc = window.goatcounter;
    if (!kind || !gc || !gc.count) return;
    gc.count({ path: kind, title: kind, event: true });
    gc.count({ path: "interested", title: "interested", event: true });
  }
  document.addEventListener("click", onUse, true);
  document.addEventListener("auxclick", onUse, true);

  if (!me.hasAttribute("data-panel")) return;

  // ---- side panel ----
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function w(en, ar) {
    return '<span class="l-en" lang="en">' + esc(en) + '</span><span class="l-ar" lang="ar">' + esc(ar) + "</span>";
  }
  function num(n) { return Number(n).toLocaleString("en-US"); }
  function lang() { return document.documentElement.dataset.lang === "ar" ? "ar" : "en"; }
  function country(code, l) {
    if (!code) return l === "ar" ? "غير معروفة" : "Unknown";
    try { return new Intl.DisplayNames([l], { type: "region" }).of(code); } catch (e) { return code; }
  }
  function when(key, l) {
    var month = key.length === 7;
    return new Date(key + (month ? "-01" : "") + "T00:00:00Z").toLocaleDateString(l === "ar" ? "ar-EG-u-nu-latn" : "en-GB",
      month ? { month: "long", year: "numeric", timeZone: "UTC" } : { day: "numeric", month: "long", timeZone: "UTC" });
  }
  var ACTIONS = {
    download: ["Downloads", "تنزيل ملفات"],
    cite: ["Copied citations", "نسخ استشهاد"],
    research: ["Papers and research profiles", "فتح الأبحاث والصفحات البحثية"],
    contact: ["E-mail", "مراسلة بالبريد"],
    video: ["Videos", "مشاهدة فيديو"]
  };

  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "vs-tab";
  btn.setAttribute("aria-haspopup", "dialog");
  btn.innerHTML = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
    '<path d="M4 20v-7M10 20V5M16 20v-10M2 20h20"/></svg><span class="vs-tab-text">' + w("Visitors", "الزوار") + "</span>";
  var dlg = document.createElement("dialog");
  dlg.className = "vs-panel";
  dlg.setAttribute("aria-labelledby", "vs-title");
  dlg.innerHTML = '<div class="vs-in"><div class="vs-head"><h2 id="vs-title">' + w("Visitor statistics", "إحصاءات الزوار") + "</h2>" +
    '<button type="button" class="vs-close" aria-label="Close / إغلاق">×</button></div><div class="vs-body" aria-live="polite"></div></div>';
  document.body.appendChild(btn);
  document.body.appendChild(dlg);
  var body = dlg.querySelector(".vs-body"), data = null, range = "month";

  function bars(title, rows) {
    if (!rows.length) return "";
    var max = Math.max.apply(null, rows.map(function (r) { return r.n; }));
    return '<section><h3>' + title + '</h3><ul class="vs-bars">' + rows.map(function (r) {
      return '<li><span class="vs-name">' + r.label + '</span><b dir="ltr">' + r.text + "</b>" +
        '<i aria-hidden="true"><i style="width:' + Math.max(2, r.n / max * 100) + '%"></i></i></li>';
    }).join("") + "</ul></section>";
  }
  function shares(list, label) {
    return list.map(function (r) { return { label: label(r[0]), n: r[1], text: r[1] + "%" }; });
  }

  // one column per day (or month); days with no visits are filled in as zero
  function filled(series) {
    if (range === "all") return series;
    var have = {}, out = [], end = Date.parse(data.updated.slice(0, 10) + "T00:00:00Z");
    series.forEach(function (s) { have[s[0]] = s[1]; });
    for (var i = 29; i >= 0; i--) {
      var k = new Date(end - i * 864e5).toISOString().slice(0, 10);
      out.push([k, have[k] || 0]);
    }
    return out;
  }
  function caption(s) {
    return w(when(s[0], "en") + ": ", when(s[0], "ar") + ": ") + "<b>" + num(s[1]) + "</b> " + w("visits", "زيارة");
  }
  function chart(series) {
    if (!series.length) return "";
    var top = series.reduce(function (a, b) { return b[1] > a[1] ? b : a; });
    if (!top[1]) return "";
    var best = w("Busiest: ", "الأعلى: ") + caption(top);
    return "<section><h3>" + (range === "all" ? w("Visits per month", "الزيارات شهريًا") : w("Visits per day", "الزيارات يوميًا")) + "</h3>" +
      '<div class="vs-cols" aria-hidden="true">' + series.map(function (s, i) {
        return '<span data-i="' + i + '"><i style="height:' + (s[1] ? Math.max(3, s[1] / top[1] * 100) : 0) + '%"></i></span>';
      }).join("") + '</div><p class="vs-cap">' + best + "</p></section>";
  }

  function render() {
    var d = data && data[range];
    if (!d) {
      body.innerHTML = '<p class="muted">' + w("Counting has just started. The first numbers appear within a few hours.",
        "بدأ العدّ للتو، وتظهر أول الأرقام خلال ساعات قليلة.") + "</p>";
      return;
    }
    var tab = function (key, en, ar) {
      return '<button type="button" class="btn btn-sm" data-range="' + key + '" aria-pressed="' + (range === key) + '">' + w(en, ar) + "</button>";
    };
    var series = filled(d.series);
    body.innerHTML =
      '<div class="vs-range">' + tab("month", "Last 30 days", "آخر 30 يومًا") + tab("all", "Since the start", "منذ البداية") + "</div>" +
      '<div class="vs-kpis"><div><b>' + num(d.visits) + "</b>" + w("visits", "زيارة") + "</div><div><b>" + num(d.interested) + "</b>" +
      w("interested visits", "زيارة مهتم") + "</div></div>" +
      '<p class="vs-note">' + w("An interested visit downloaded a file, copied a citation, opened a paper, profile or video, or clicked the e-mail address.",
        "زيارة المهتم هي التي نزّل صاحبها ملفًا، أو نسخ استشهادًا، أو فتح بحثًا أو صفحة بحثية أو فيديو، أو ضغط على البريد.") + "</p>" +
      chart(series) +
      bars(w("Top countries", "الدول الأكثر زيارة"), shares(d.countries, function (c) { return w(country(c, "en"), country(c, "ar")); })) +
      bars(w("Where visitors come from", "من أين يأتي الزائر"), shares(d.sources, function (s) {
        return s ? "<bdi>" + esc(s) + "</bdi>" : w("Direct or unknown", "مباشر أو غير معروف");
      })) +
      bars(w("What interested visitors did", "ماذا فعل المهتمون"), Object.keys(ACTIONS).filter(function (k) { return d.actions[k]; })
        .map(function (k) { return { label: w(ACTIONS[k][0], ACTIONS[k][1]), n: d.actions[k], text: num(d.actions[k]) }; })
        .sort(function (a, b) { return b.n - a.n; })) +
      bars(w("Most visited pages", "الصفحات الأكثر زيارة"), d.pages.map(function (p) {
        return { label: '<a href="' + esc(siteUrl + (lang() === "ar" && p[1].ar !== p[1].en ? "ar/" : "") + p[0].slice(1)) + '">' + w(p[1].en, p[1].ar) + "</a>", n: p[2], text: num(p[2]) };
      })) +
      '<p class="vs-note">' + w("Updated " + new Date(data.updated).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }),
        "آخر تحديث " + new Date(data.updated).toLocaleString("ar-EG-u-nu-latn", { dateStyle: "medium", timeStyle: "short" })) + ". " +
      w("No cookies and no personal data; counted by ", "بلا كوكيز ولا بيانات شخصية، والعدّ بواسطة ") +
      '<a href="https://www.goatcounter.com" rel="noopener" target="_blank">GoatCounter</a>.</p>';

    var cols = body.querySelector(".vs-cols"), cap = body.querySelector(".vs-cap");
    if (cols) {
      var best = cap.innerHTML;
      cols.addEventListener("pointerover", function (e) {
        var c = e.target.closest("[data-i]");
        if (c) cap.innerHTML = caption(series[+c.getAttribute("data-i")]);
      });
      cols.addEventListener("pointerleave", function () { cap.innerHTML = best; });
    }
  }

  btn.addEventListener("click", function () {
    dlg.showModal();
    if (data) return;
    body.innerHTML = '<p class="muted">' + w("Loading…", "جارٍ التحميل…") + "</p>";
    fetch(dataUrl).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    }).then(function (d) { data = d; render(); }).catch(function () {
      body.innerHTML = '<p class="muted">' + w("Could not load the statistics. Close the panel and try again.",
        "تعذّر تحميل الإحصاءات. أغلق اللوحة وحاول مرة أخرى.") + "</p>";
    });
  });
  dlg.addEventListener("click", function (e) {
    if (e.target === dlg || e.target.closest(".vs-close")) { dlg.close(); return; }
    var r = e.target.closest("[data-range]");
    if (r) {
      range = r.getAttribute("data-range");
      render();
      body.querySelector('[data-range="' + range + '"]').focus();
    }
  });
  document.addEventListener("langchange", function () { if (data) render(); });
})();
