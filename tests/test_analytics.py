"""python tests/test_analytics.py  (no network: the GoatCounter API is replaced by a stub)"""
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).parent.parent))
import analytics as A

DAY = lambda n: [{"day": "2026-12-28", "daily": n}]
API = {
    "total": {"total": 130, "total_events": 30},
    "hits": {"more": False, "hits": [
        {"path": "/ar/", "path_id": 1, "count": 40, "event": False, "stats": DAY(40)},
        {"path": "/", "path_id": 2, "count": 50, "event": False, "stats": DAY(50)},
        {"path": "/<script>", "path_id": 3, "count": 10, "event": False, "stats": DAY(10)},
        {"path": "interested", "path_id": 4, "count": 12, "event": True, "stats": DAY(12)},
        {"path": "download", "path_id": 5, "count": 18, "event": True, "stats": DAY(18)}]},
    "locations": {"stats": [{"id": "EG", "name": "Egypt", "count": 75}, {"id": "SA", "name": "Saudi Arabia", "count": 25}]},
    "toprefs": {"stats": [{"name": "Google", "count": 60}, {"name": "www.linkedin.com/feed", "count": 20},
                          {"name": "com.linkedin.android", "count": 10}, {"name": "site.test/x", "count": 99},
                          {"name": "", "count": 10}]},
}


def site(d):
    out = Path(d)
    for rel, text in {"index.html": '<head><title>Home | X</title><link href="static/style.css"></head><body></body>',
                      "ar/index.html": '<head><title>x</title><link href="/static/style.css"></head><body></body>',
                      "tools/t/index.html": "<head><title>T</title></head>\r\n<body></body>",
                      "google1.html": "google-site-verification"}.items():
        (out / rel).parent.mkdir(parents=True, exist_ok=True)
        (out / rel).write_bytes(text.encode())
    return out


class Tests(unittest.TestCase):
    def test_sources_keep_only_the_site_name(self):
        for raw, name in {"https://scholar.google.com.eg/x": "Google Scholar", "www.google.com.eg": "Google", "t.co/abc": "X",
                          "l.facebook.com": "Facebook", "mail.example.org/inbox?user=me": "mail.example.org",
                          "<b>x</b>": "", "notgoogle.com": "notgoogle.com", "netflix.com": "netflix.com"}.items():
            self.assertEqual(A.source_name(raw), name, raw)

    def test_numbers(self):
        with mock.patch.object(A, "_api", lambda c, t, path, **k: API[path]):
            r = A.collect("c", "t", "a", "b", {"/": {"en": "Home", "ar": "الرئيسية"}}, "site.test", False)
        self.assertEqual((r["visits"], r["interested"], r["actions"]), (100, 12, {"download": 18}))
        self.assertEqual(r["countries"], [["EG", 75.0], ["SA", 25.0]])
        self.assertEqual(r["sources"], [["Google", 60.0], ["LinkedIn", 30.0], ["", 10.0]])
        self.assertEqual([(p[0], p[2]) for p in r["pages"]], [("/", 90)])  # both languages together, made-up path left out
        self.assertEqual(r["series"], [("2026-12-28", 100)])               # events are not visits

    def test_pages(self):
        with tempfile.TemporaryDirectory() as d, mock.patch.object(A, "build_stats", lambda *a: {"error": "no-key"}):
            out = site(d)
            before = {f: f.read_bytes() for f in out.rglob("*.html")}
            A.add({}, out, "https://site.test")
            self.assertEqual(before, {f: f.read_bytes() for f in out.rglob("*.html")})  # off by default
            A.add({"analytics": {"goatcounter": "demo"}}, out, "https://site.test")
            tool = (out / "tools/t/index.html").read_bytes().decode()
            self.assertIn('src="../../static/stats.js" defer', tool)
            self.assertIn("\r\n", tool)
            self.assertIn("data-panel", (out / "ar/index.html").read_text())
            self.assertEqual((out / "google1.html").read_text(), "google-site-verification")
            self.assertEqual(json.loads((out / "stats.json").read_text()), {"error": "no-key"})

    def test_failure_reason_without_the_key(self):
        def fail(error):
            def api(*a, **k):
                raise error
            return api
        http = lambda c: A.urllib.error.HTTPError("u", c, "x", {}, None)
        with tempfile.TemporaryDirectory() as d, mock.patch.object(A.urllib.request, "urlopen", fail(OSError())), \
                mock.patch("builtins.print") as out:
            self.assertEqual(A.build_stats("demo", "", site(d), "https://site.test"), {"error": "no-key"})
            for error, reason in ((http(401), "http-401"), (http(403), "http-403"), (ValueError("Bearer s3cret-key"), "ValueError")):
                with mock.patch.object(A, "_api", fail(error)):
                    self.assertEqual(A.build_stats("demo", "s3cret-key", site(d), "https://site.test"), {"error": reason})
            self.assertNotIn("s3cret-key", str(out.call_args_list))

    def test_token_never_published(self):
        with tempfile.TemporaryDirectory() as d, mock.patch.object(A, "_api", lambda c, t, path, **k: API[path]), \
                mock.patch.dict("os.environ", {"GOATCOUNTER_TOKEN": "s3cret-key"}):
            out = site(d)
            A.add({"analytics": {"goatcounter": "demo"}}, out, "https://site.test")
            self.assertFalse([f for f in out.rglob("*") if f.is_file() and b"s3cret-key" in f.read_bytes()])


if __name__ == "__main__":
    unittest.main()
