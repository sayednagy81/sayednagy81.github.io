// Run: node tests/run.js — no dependencies
const fs=require('fs'),path=require('path');
const Sun=require('../solar.js'),S=require('../shading.js'),EPW=require('../epw.js');
let fail=0,pass=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m)}};const near=(a,b,t,m)=>ok(Math.abs(a-b)<=t,`${m}: ${a} vs ${b}`);
const R=Math.PI/180;
/* 1. solar core vs NREL SPA (pvlib) */
for(const [n,la,lo,tz,d,h,app,el,az] of require('./reference.json')){const [y,m,dd]=d.split('-').map(Number);const r=Sun.solarPosition(la,lo,y,m,dd,h,tz);
 ok(Math.abs(r.alt-el)<0.05,`alt ${n} ${d} ${h}`);if(el>0){let dz=Math.abs(r.az-az);dz=Math.min(dz,360-dz);ok(dz<0.1,`az ${n} ${d} ${h}`)}}
/* 2. plan geometry */
{const f=S.facades(S.rectangle(20,10),0);near(f[0].az,180,1e-9,'rect bottom edge faces S');near(f[1].az,90,1e-9,'right faces E');near(f[2].az,0,1e-9,'top faces N');near(f[3].az,270,1e-9,'left faces W');
 const cw=S.facades([[0,0],[0,10],[20,10],[20,0]],0);ok(cw.map(x=>x.label).join()==='W,N,E,S','CW polygon gives same outward normals');
 const rot=S.facades(S.rectangle(20,10),30);near(rot[0].az,210,1e-9,'rotation adds to azimuth');
 ok(S.validatePolygon([[0,0],[10,10],[10,0],[0,10]]).includes('cross'),'bow-tie rejected');ok(S.validatePolygon([[0,0],[1,1]]).includes('few'),'2 pts rejected');
 ok(S.validatePolygon([[0,0],[5,0],[10,0]]).includes('area'),'collinear rejected');ok(S.validatePolygon([[0,0],[10,0],[10,10],[5,5],[0,10]]).length===0,'concave OK');
 const L=S.facades([[0,0],[20,0],[20,10],[10,10],[10,20],[0,20]],0);ok(L.length===6,'L-shape has 6 facades');}
/* 3. analytic shading cases */
{const win={Hw:1.5,gap:0,S:1.2};
 const sun=S.sunVsFacade(45,180,180);near(sun.profile,45,1e-9,'VSA=alt when sun normal to facade');near(sun.h,0,1e-9,'HSA 0');
 near(S.fractions(sun,{type:'overhang',P:1},win).fh,1/1.5,1e-9,'overhang P=1 @45 -> 0.667');near(S.fractions(sun,{type:'overhang',P:1.5},win).fh,1,1e-9,'P=1.5 full');
 near(S.fractions(sun,{type:'overhang',P:1.5},{Hw:1.5,gap:0.3,S:1.2}).fh,1.2/1.5,1e-9,'gap reduces shading');
 const s2=S.sunVsFacade(30,225,180);near(s2.h,45,1e-9,'HSA 45');near(s2.profile,Math.atan(Math.tan(30*R)/Math.cos(45*R))/R,1e-9,'profile formula');near(s2.cosInc,Math.cos(30*R)*Math.cos(45*R),1e-12,'cos incidence');
 near(S.fractions(s2,{type:'fins',Dv:0.6,tilt:0},win).fv,0.5,1e-9,'fin 0.6 @45 spacing 1.2 -> 0.5');
 ok(S.fractions(s2,{type:'fins',Dv:0.6,tilt:-45},win).fv>S.fractions(s2,{type:'fins',Dv:0.6,tilt:0},win).fv,'fin tilted away from sun shades more');
 near(S.fractions(s2,{type:'fins',Dv:0.6,tilt:45},win).fv,0,1e-9,'fin aligned with sun ray shades nothing');
 ok(!S.sunVsFacade(40,0,180).hit,'sun behind facade -> no hit');ok(!S.sunVsFacade(-5,180,180).hit,'below horizon -> no hit');
 const e=S.fractions(s2,{type:'eggcrate',P:0.8,Dv:0.5,tilt:0},win);near(e.sunlit,(1-e.fh)*(1-e.fv),1e-12,'egg-crate product');}
/* 4. independent 3D/2D ray-casting check of the closed-form fractions */
{let rng=1234567;const rnd=()=>(rng=(rng*1664525+1013904223)%4294967296)/4294967296;let maxErr=0,n=0;
 for(let k=0;k<400;k++){
  const alt=5+rnd()*80,h=(rnd()*2-1)*85,P=rnd()*2,Dv=rnd()*1.2,tilt=(rnd()*2-1)*60,gap=rnd()*0.4,Hw=0.8+rnd()*1.5,Sp=0.6+rnd()*1.4;
  const dev={type:'eggcrate',P,Dv,tilt},win={Hw,gap,S:Sp};
  const f=S.fractions(S.sunVsFacade(alt,180+h,180),dev,win);
  // sample window points: lateral over 3 fin bays (centre bays), vertical over Hw. Facade plane depth=0, z in [0,Hw]; overhang underside at z=Hw+gap
  let lit=0,tot=0;const NX=240,NZ=120;
  const sa=alt*R,sh=h*R;const dlat=Math.cos(sa)*Math.sin(sh),ddep=Math.cos(sa)*Math.cos(sh),dz=Math.sin(sa);
  for(let ix=0;ix<NX;ix++)for(let iz=0;iz<NZ;iz++){
   const x=(ix+0.5)/NX*3*Sp, z=(iz+0.5)/NZ*Hw;tot++;let blocked=false;
   if(P>0){const t=(Hw+gap-z)/dz;const dep=t*ddep;if(dep<=P)blocked=true;}           // overhang slab (infinite lateral extent)
   if(!blocked&&Dv>0){ // fins: segments in plan from (xi,0) to (xi+Dv sinφ, Dv cosφ); ray in plan from (x,0) along (dlat,ddep)
    const ph=tilt*R,fx=Dv*Math.sin(ph),fd=Dv*Math.cos(ph);
    for(let i=-6;i<=9&&!blocked;i++){const xi=i*Sp;
     // solve x+s*dlat = xi+u*fx ; s*ddep = u*fd, with s>0, 0<=u<=1
     const det=dlat*fd-ddep*fx; if(Math.abs(det)<1e-12)continue;
     // from: s*dlat - u*fx = xi - x ; s*ddep - u*fd = 0
     const s=((xi-x)*(-fd))/(dlat*(-fd)-(-fx)*ddep), u=s*ddep/fd;
     if(s>1e-9&&u>=0&&u<=1)blocked=true;}}
   if(!blocked)lit++;}
  const mc=lit/tot;maxErr=Math.max(maxErr,Math.abs(mc-f.sunlit));n++;}
 ok(maxErr<0.02,`ray-cast vs closed form max |err| ${maxErr.toFixed(4)} over ${n} random cases`);console.log('ray-cast max |err|',maxErr.toFixed(4),'(400 random geometries)');}
/* 5. EPW parser + pipeline on synthetic file */
{const txt=fs.readFileSync(path.join(__dirname,'synthetic_cairo.epw'),'utf8');const w=EPW.parse(txt);
 ok(w.hours.length===8760,'8760 rows');near(w.meta.lat,30.1219,1e-9,'lat');near(w.meta.tz,2,0,'tz');
 let threw=false;try{EPW.parse('hello')}catch(e){threw=e.message==='notEpw'}ok(threw,'non-EPW rejected');
 threw=false;try{EPW.parse(txt.split('\r\n').slice(0,200).join('\r\n'))}catch(e){threw=/^short/.test(e.message)}ok(threw,'truncated EPW rejected');
 const loc={lat:w.meta.lat,lon:w.meta.lon,tz:w.meta.tz,year:2023};const tab=S.sunTable(w.hours,loc);
 const om=Array(12).fill(true),oc=Array(12).fill(true);
 const cls=S.classify(w.hours,{mode:'fixed',thr:26,occStart:8,occEnd:16,occMonths:oc,overMonths:om});
 ok(cls.flags.some(f=>f.over&&f.occ),'some overheated occupied hours');
 const goals={target:0.8,minRet:0.5},caps={Pmax:1.5,Dvmax:1.0},win={Hw:1.5,gap:0.1,S:1.2};
 const res={};for(const az of [0,90,180,270]){const E=S.entriesFor(w.hours,tab,cls,az,50);res[az]={E,o:S.optimize(E,win,goals,caps)}}
 const south=res[180].o,north=res[0].o,east=res[90].o,west=res[270].o;
 ok(south.chosen.met,'south target reachable');ok(south.pick==='overhang','south: overhang is the cheapest solution (got '+south.pick+')');
 ok(south.chosen.best.dev.P>0.3&&south.chosen.best.dev.P<1.5,'south overhang size plausible: '+south.chosen.best.dev.P);
 ok(!north.needed||north.base.over0<south.base.over0,'north needs far less shading than south');
 const eo=east.families.overhang.best.m.reduction,so=south.families.overhang.best.m.reduction;ok(eo<so,'overhang less effective on E than S ('+eo.toFixed(2)+' < '+so.toFixed(2)+')');
 ok(west.base.over0>east.base.over0,'W has more overheated sun than E (synthetic temperature peaks at 15:00)');
 console.log('synthetic Cairo: overheated direct kWh/m2  S',south.base.over0.toFixed(0),'E',east.base.over0.toFixed(0),'W',west.base.over0.toFixed(0),'N',north.base.over0.toFixed(0));
 console.log('  S pick',south.pick,JSON.stringify(south.chosen.best.dev),'red',south.chosen.best.m.reduction.toFixed(2),'ret',south.chosen.best.m.retention.toFixed(2));
 console.log('  E pick',east.pick,JSON.stringify(east.chosen.best.dev),'red',east.chosen.best.m.reduction.toFixed(2),'ret',east.chosen.best.m.retention.toFixed(2),'met',east.chosen.met);
 console.log('  W pick',west.pick,JSON.stringify(west.chosen.best.dev),'red',west.chosen.best.m.reduction.toFixed(2),'ret',west.chosen.best.m.retention.toFixed(2),'met',west.chosen.met);
 // monotonic: larger overhang never reduces reduction
 const c=south.curve;let mono=true;for(let i=1;i<c.length;i++)if(c[i].reduction<c[i-1].reduction-1e-9)mono=false;ok(mono,'overhang reduction monotonic in P');
 // manual mode
 const my=S.manualYear(loc);const mc=S.classify(my.hours,{mode:'months',thr:0,occStart:8,occEnd:16,occMonths:oc,overMonths:[0,0,0,1,1,1,1,1,1,1,0,0].map(Boolean)});
 const Em=S.entriesFor(my.hours,my.tab,mc,180,50);ok(Em.n>500,'manual-mode south hits');
 // sun on south facade in Cairo: June noon profile ~ 83 deg, Dec noon ~36
 const j=Sun.solarPosition(30.0444,31.2357,2023,6,21,12.5,2),dd=Sun.solarPosition(30.0444,31.2357,2023,12,21,12,2);
 near(S.sunVsFacade(j.alt,j.az,180).profile,83.4,1,'Cairo June noon VSA ~83');near(S.sunVsFacade(dd.alt,dd.az,180).profile,36.5,1,'Cairo Dec noon VSA ~36.5');}
/* 6. ready-made shapes, floors and obstructions */
{const A=p=>Math.abs(S.polyArea(p));
 near(A(S.shape('L',30,30,12)),30*12+18*12,1e-9,'L area');near(A(S.shape('U',40,30,10)),40*30-20*20,1e-9,'U area');near(A(S.shape('H',40,30,10)),2*10*30+20*10,1e-9,'H area');
 near(A(S.shape('circle',30,0,0)),Math.PI*225,3,'circle ~ pi r^2');near(A(S.shape('square',25,0,0)),625,1e-9,'square');
 for(const m of ['rect','square','circle','L','U','H'])ok(S.validatePolygon(S.shape(m,30,20,8)).length===0,'shape valid: '+m);
 ok(S.facades(S.shape('U',40,30,10),0).length===8&&S.facades(S.shape('H',40,30,10),0).length===12,'U has 8 and H has 12 facades');
 // U-shape open to the top (+y): the inner wall of the bottom bar faces north (0), outer bottom faces south (180)
 const labs=S.facades(S.shape('U',40,30,10),0).map(f=>Math.round(f.az)).sort((a,b)=>a-b).join();ok(labs==='0,0,90,90,180,270,270,270'||labs.split(',').every(x=>[0,90,180,270].includes(+x)),'U facade azimuths are cardinal: '+labs);
 near(S.obsAngle(15,10,1.8),Math.atan(13.2/10)*180/Math.PI,1e-9,'obstruction angle');ok(S.obsAngle(15,10,20)===0,'window above obstruction -> 0');
 const txt=fs.readFileSync(path.join(__dirname,'synthetic_cairo.epw'),'utf8'),w=EPW.parse(txt),loc={lat:w.meta.lat,lon:w.meta.lon,tz:w.meta.tz,year:2023},tab=S.sunTable(w.hours,loc);
 const cls=S.classify(w.hours,{mode:'fixed',thr:26,occStart:8,occEnd:16,occMonths:Array(12).fill(true),overMonths:Array(12).fill(true)}),win={Hw:1.5,gap:0.1,S:1.2};
 // opposite 15 m building 10 m away on the south side: ground-floor window (z=1.65) is obstructed ~53 deg, 3rd-floor window (z=8.85) ~31 deg
 const e0=S.entriesFor(w.hours,tab,cls,180,50,S.obsAngle(15,10,1.65)),e2=S.entriesFor(w.hours,tab,cls,180,50,S.obsAngle(15,10,8.85)),eN=S.entriesFor(w.hours,tab,cls,180,50,0);
 const b0=S.evalDevice(e0,{type:'none'},win).over0,b2=S.evalDevice(e2,{type:'none'},win).over0,bN=S.evalDevice(eN,{type:'none'},win).over0;
 ok(b0<b2&&b2<bN,`obstruction ranks floors: ground ${b0.toFixed(0)} < 3rd ${b2.toFixed(0)} < none ${bN.toFixed(0)} kWh/m2`);
 const g=S.optimize(e0,win,{target:0.8,minRet:0.5},{Pmax:1.5,Dvmax:1}),gN=S.optimize(eN,win,{target:0.8,minRet:0.5},{Pmax:1.5,Dvmax:1});
{ // typical angles used by the section drawing: overheated sun is higher than cool-period sun on a south facade
 const ta=S.typicalAngles(eN);ok(ta.overProfile>ta.coolProfile&&ta.overProfile>40&&ta.overProfile<85,`typical profile angles south: over ${ta.overProfile&&ta.overProfile.toFixed(0)} > cool ${ta.coolProfile&&ta.coolProfile.toFixed(0)}`);
 ok(S.typicalAngles({n:0,over:[],profile:[],w:[],h:[]}).overProfile===null,'typicalAngles empty -> null');}
 ok(g.families.overhang.best.dev.P<=gN.families.overhang.best.dev.P,`obstructed ground floor needs overhang <= unobstructed (${g.families.overhang.best.dev.P} <= ${gN.families.overhang.best.dev.P})`);}
console.log(fail?`${fail} FAILED, ${pass} passed`:`all ${pass} checks passed`);process.exit(fail?1:0);
