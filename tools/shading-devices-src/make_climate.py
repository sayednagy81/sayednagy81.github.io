"""Convert TMYx EPW files (climate.onebuilding.org, CC BY 4.0) into compact JSON for the shading tool.
Usage: python3 make_climate.py <folder with the .epw files>   ->  writes static/climate/<id>.json
Keeps only what the tool uses: header (city, lat, lon, tz, elevation), dry-bulb (x10, int) and direct normal irradiance (Wh/m2) for the 8760 hours."""
import json, sys, glob, os
MD = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
CITIES = {  # id: (file pattern, English name, Arabic name)
    "cairo": ("EGY_QH_Cairo.Intl.AP.623660", "Cairo", "القاهرة"),
    "helwan": ("EGY_QH_Helwan.623780", "Helwan", "حلوان"),
    "alexandria": ("EGY_IK_Alexandria-Nozha.Intl.AP.623180", "Alexandria", "الإسكندرية"),
    "aswan": ("EGY_AN_Aswan.Intl.AP.624140", "Aswan", "أسوان"),
    "luxor": ("EGY_UQ_Luxor.Intl.AP.624050", "Luxor", "الأقصر"),
    "sohag": ("EGY_SJ_Sohag.AP.623980", "Sohag", "سوهاج"),
    "asyut": ("EGY_AT_Asyut.Intl.AP.623930", "Asyut", "أسيوط"),
    "hurghada": ("EGY_BA_Hurghada.Intl.AP.624630", "Hurghada", "الغردقة"),
    "matrouh": ("EGY_MT_Mersa.Matruh.AP.623060", "Mersa Matruh", "مرسى مطروح"),
    "portsaid": ("EGY_BS_Port.Said.AP.623320", "Port Said", "بورسعيد"),
}
src = sys.argv[1]; out = os.path.join(os.path.dirname(__file__), "..", "..", "static", "climate"); os.makedirs(out, exist_ok=True)
for cid, (pat, en, ar) in CITIES.items():
    f = glob.glob(os.path.join(src, pat + "*.epw"))[0]
    lines = open(f, encoding="utf-8", errors="replace").read().splitlines()
    loc = lines[0].split(",")
    start = next(i for i, l in enumerate(lines) if l.startswith("DATA PERIODS")) + 1
    rows = [l.split(",") for l in lines[start:] if l.strip()]
    assert len(rows) == 8760, (cid, len(rows))
    t, dni, k = [], [], 0
    for m in range(1, 13):
        for d in range(1, MD[m - 1] + 1):
            for h in range(1, 25):
                r = rows[k]; k += 1
                assert (int(r[1]), int(r[2]), int(r[3])) == (m, d, h), (cid, k, r[:4])
                v = float(r[6]); x = float(r[14])
                t.append(None if v > 90 else round(v * 10)); dni.append(0 if x >= 9999 or x < 0 else round(x))
    meta = {"city": loc[1], "country": loc[3], "wmo": loc[5], "lat": float(loc[6]), "lon": float(loc[7]), "tz": float(loc[8]), "elev": float(loc[9]),
            "year": int(rows[0][0]) if int(rows[0][0]) > 1900 else 2023, "file": os.path.basename(f)}
    json.dump({"id": cid, "en": en, "ar": ar, "meta": meta, "t": t, "dni": dni}, open(os.path.join(out, cid + ".json"), "w"), separators=(",", ":"), ensure_ascii=False)
    print(cid, meta["lat"], meta["lon"], meta["tz"], os.path.getsize(os.path.join(out, cid + ".json")) // 1024, "KB")
