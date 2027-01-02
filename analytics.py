"""Visitor statistics: GoatCounter (cookie-free, free for personal sites) plus the side panel that shows them.

Setup: put the GoatCounter site code in content/profile.json -> "analytics": {"goatcounter": "CODE"} and the API key
in the repository secret GOATCOUNTER_TOKEN. The key is used only here, at build time: the browser gets the finished
totals in stats.json and never sees the key. With no site code nothing is added to the pages.
"""
import html
import json
import os
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone

# event names sent by static/stats.js; "interested" is sent with each of the others, and GoatCounter counts it
# once per visit, so it is the number of interested visits rather than the number of clicks
INTERESTED = "interested"
KINDS = ("download", "cite", "research", "contact", "video")
START = "2026-12-01T00:00:00Z"  # before the counter existed, so it means "since the beginning"

# the same site under its different addresses -> one name
SOURCES = [(re.compile(p, re.I), name) for p, name in (
    (r"^google$|(^|\.)google\.[a-z.]+$|googlequicksearchbox", "Google"),
    (r"^scholar\.google\.", "Google Scholar"),
    (r"(^|\.)bing\.com$", "Bing"),
    (r"(^|\.)(facebook\.com|fb\.com|fb\.me)$|^com\.facebook\.", "Facebook"),
    (r"(^|\.)(linkedin\.com|lnkd\.in)$|^com\.linkedin\.", "LinkedIn"),
    (r"^(t\.co|(www\.|mobile\.)?(twitter|x)\.com)$", "X"),
    (r"(^|\.)(youtube\.com|youtu\.be)$", "YouTube"),
    (r"(^|\.)(whatsapp\.com|wa\.me)$|^com\.whatsapp", "WhatsApp"),
    (r"(^|\.)(t\.me|telegram\.org)$|^org\.telegram", "Telegram"),
    (r"(^|\.)researchgate\.net$", "ResearchGate"),
    (r"(^|\.)academia\.edu$", "Academia.edu"),
    (r"(^|\.)orcid\.org$", "ORCID"),
    (r"^build2wise\.blogspot\.", "Build2Wise Blog"),
    (r"(^|\.)(chatgpt\.com|openai\.com)$", "ChatGPT"),
)]
SOURCES.insert(0, SOURCES.pop(1))  # Google Scholar must be tested before Google


def source_name(raw):
    """Host name only: a full referrer can hold a private address, and this list is public. "" = direct/unknown."""
    raw = re.sub(r"^[a-z][a-z0-9+.-]*://", "", (raw or "").strip(), flags=re.I)
    host = raw.split("/")[0].split("?")[0]
    for pattern, name in SOURCES:
        if pattern.search(host):
            return name
    host = host.lower()
    host = host[4:] if host.startswith("www.") else host
    return host if re.fullmatch(r"[a-z0-9-]+(\.[a-z0-9-]+)+", host) else ""


def _api(code, token, path, **params):
    url = f"https://{code}.goatcounter.com/api/v0/stats/{path}?{urllib.parse.urlencode(params, doseq=True)}"
    req = urllib.request.Request(url, headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"})
    for attempt in range(3):
        time.sleep(0.35)  # the API allows 4 requests a second
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == 2:
                raise
            time.sleep(2)


def _shares(counts, limit):
    """[(key, percent)] of the largest entries. Percentages, because GoatCounter counts events here as well."""
    total = sum(counts.values())
    top = sorted(counts.items(), key=lambda kv: -kv[1])[:limit]
    return [[k, round(100 * n / total, 1)] for k, n in top if n] if total else []


def collect(code, token, start, end, titles, own_host, by_month):
    span = {"start": start, "end": end}
    total = _api(code, token, "total", **span)

    hits, seen = [], []
    for _ in range(5):  # 100 paths per request
        page = _api(code, token, "hits", limit=100, exclude_paths=seen, **span)
        hits += page.get("hits") or []
        seen = [h["path_id"] for h in hits]
        if not page.get("more"):
            break

    pages, events, series = {}, {}, {}
    for h in hits:
        if h.get("event"):
            events[h["path"]] = h["count"]
            continue
        for s in h.get("stats") or []:
            key = s["day"][:7] if by_month else s["day"][:10]
            series[key] = series.get(key, 0) + (s.get("daily") or 0)
        # the Arabic and English copies are one page; unknown paths are skipped (anyone can send a made-up path)
        path = re.sub(r"^/ar(?=/)", "", h["path"].split("?")[0])
        if path in titles:
            pages[path] = pages.get(path, 0) + h["count"]

    countries = {}
    for s in _api(code, token, "locations", limit=100, **span).get("stats") or []:
        c = s.get("id") or ""
        c = c if re.fullmatch(r"[A-Z]{2}", c) else ""
        countries[c] = countries.get(c, 0) + s["count"]

    sources = {}
    for s in _api(code, token, "toprefs", limit=100, **span).get("stats") or []:
        name = source_name(s.get("name"))
        if name != own_host:
            sources[name] = sources.get(name, 0) + s["count"]

    return {
        "visits": max(0, total.get("total", 0) - total.get("total_events", 0)),
        "interested": events.get(INTERESTED, 0),
        "actions": {k: events[k] for k in KINDS if events.get(k)},
        "countries": _shares(countries, 8),
        "sources": _shares(sources, 8),
        "pages": [[p, titles[p], n] for p, n in sorted(pages.items(), key=lambda kv: -kv[1])[:6] if n],
        "series": sorted(series.items()),
    }


def page_titles(out):
    """{"/tools/": {"en": ..., "ar": ...}} read from the built pages, without the " | site name" ending."""
    def title(f):
        m = re.search(r"<title>(.*?)</title>", f.read_text(encoding="utf-8"), re.S) if f.exists() else None
        return html.unescape(m.group(1)).split(" | ")[0].strip() if m else ""

    titles = {}
    for f in out.rglob("*.html"):
        rel = f.relative_to(out).as_posix()
        if rel.startswith("ar/"):
            continue
        path = "/" + re.sub(r"(^|/)index\.html$", r"\1", rel)
        en = title(f)
        if en:
            titles[path] = {"en": en, "ar": title(out / "ar" / rel) or en}
    if "/" in titles:
        titles["/"] = {"en": "Home", "ar": "الرئيسية"}
    return titles


PROBLEMS = {
    "no-key": "the repository secret GOATCOUNTER_TOKEN is missing (Settings > Secrets and variables > Actions > Repository secrets)",
    "http-401": "GoatCounter does not know this key: create a new one and update the secret GOATCOUNTER_TOKEN",
    "http-403": 'the key has no "Read statistics" permission: switch it on in GoatCounter > API',
}


def build_stats(code, token, out, site):
    """Fresh totals; else the ones already on the live site; else {"error": reason}, readable at /stats.json."""
    if token:
        try:
            now = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0) + timedelta(hours=1)
            fmt = "%Y-%m-%dT%H:%M:%SZ"
            month = (now - timedelta(days=29)).replace(hour=0)
            titles, host = page_titles(out), urllib.parse.urlparse(site).hostname or ""
            return {
                "updated": datetime.now(timezone.utc).strftime(fmt),
                "month": collect(code, token, month.strftime(fmt), now.strftime(fmt), titles, host, False),
                "all": collect(code, token, START, now.strftime(fmt), titles, host, True),
            }
        except Exception as e:  # never stop the site build because of statistics
            # the code or class only: the text of some errors repeats the request, key included
            reason = f"http-{e.code}" if isinstance(e, urllib.error.HTTPError) else e.__class__.__name__
    else:
        reason = "no-key"
    # "::warning" shows on the run's summary page in GitHub
    print(f"::warning title=Visitor statistics::{PROBLEMS.get(reason, 'GoatCounter could not be read: ' + reason)}")
    try:
        with urllib.request.urlopen(site + "/stats.json", timeout=20) as r:
            old = json.loads(r.read().decode("utf-8"))
    except Exception:
        old = {}
    return old if old.get("month") else {"error": reason}


def add(profile, out, site):
    """Adds the counter to every page, and the side panel to the pages that use the site design."""
    code = (profile.get("analytics") or {}).get("goatcounter", "").strip()
    if not code:
        print("analytics: off (no GoatCounter code in profile.json)")
        return
    if not re.fullmatch(r"[a-z0-9-]+", code):
        raise SystemExit('ERROR / خطأ: "goatcounter" must be the site code only, e.g. "sayed" for sayed.goatcounter.com / '
                         "اكتب رمز الموقع فقط وليس الرابط كاملًا")
    stats = build_stats(code, os.environ.get("GOATCOUNTER_TOKEN", "").strip(), out, site)
    (out / "stats.json").write_text(json.dumps(stats, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    pages = panels = 0
    for f in out.rglob("*.html"):
        # bytes in, bytes out: hand-made pages keep their own line endings
        text = f.read_bytes().decode("utf-8")
        end = text.rfind("</body>")
        if end < 0:
            continue
        base = "../" * (len(f.relative_to(out).parts) - 1)
        panel = "static/style.css" in text
        tags = (f'<script data-goatcounter="https://{code}.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>\n'
                f'<script src="{base}static/stats.js"{" data-panel" if panel else ""} defer></script>\n')
        text = text[:end] + tags + text[end:]
        if panel:
            text = text.replace("</head>", f'<link rel="stylesheet" href="{base}static/stats.css">\n</head>', 1)
            panels += 1
        f.write_bytes(text.encode("utf-8"))
        pages += 1
    print(f"analytics: counter on {pages} pages, panel on {panels}, numbers {'ready' if stats.get('month') else 'not available'}")
