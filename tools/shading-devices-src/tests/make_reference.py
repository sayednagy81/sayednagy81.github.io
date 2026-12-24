# Generates reference.json with pvlib (NREL SPA). Run: python3 -I make_reference.py
import pvlib, pandas as pd, json
cases=[("Cairo",30.0444,31.2357,2,"2026-06-21"),("Cairo",30.0444,31.2357,2,"2026-12-21"),("Cairo",30.0444,31.2357,2,"2026-03-20"),
("Aswan",24.0889,32.8998,2,"2026-06-21"),("Alexandria",31.2001,29.9187,2,"2026-12-21"),("Riyadh",24.7136,46.6753,3,"2026-09-23"),
("London",51.5074,-0.1278,0,"2026-06-21"),("Sydney",-33.8688,151.2093,10,"2026-12-21"),("Quito",-0.18,-78.47,-5,"2026-03-20")]
out=[]
for n,la,lo,tz,d in cases:
  for h in [6,8,10,12,14,16,18]:
    t=pd.Timestamp(f"{d} {h:02d}:00",tz=f"Etc/GMT{-tz:+d}" if tz else "UTC")
    p=pvlib.solarposition.get_solarposition(t,la,lo,method='nrel_numpy',pressure=0)
    out.append([n,la,lo,tz,d,h,float(p.apparent_elevation.iloc[0]),float(p.elevation.iloc[0]),float(p.azimuth.iloc[0])])
json.dump(out,open("reference.json","w"))
