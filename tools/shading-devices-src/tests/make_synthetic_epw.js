// Builds a SYNTHETIC (not real weather) Cairo-like EPW for parser/pipeline tests: clear-sky DNI*0.8 + sinusoidal temperature.
const fs=require('fs');const S=require('../shading.js');
const loc={lat:30.1219,lon:31.4056,tz:2,year:2023};
const {hours,tab}=S.manualYear(loc);
const L=[];
L.push(`LOCATION,SYNTHETIC TEST Cairo,,EGY,none,623660,${loc.lat},${loc.lon},${loc.tz},74.0`);
for(let i=0;i<7;i++)L.push(['DESIGN CONDITIONS,0','TYPICAL/EXTREME PERIODS,0','GROUND TEMPERATURES,0','HOLIDAYS/DAYLIGHT SAVING,No,0,0,0','COMMENTS 1,SYNTHETIC test fixture - not measured data','COMMENTS 2,','DATA PERIODS,1,1,Data,Sunday, 1/ 1,12/31'][i]);
hours.forEach((o,i)=>{const doy=o.doy;const tm=21.5-8.5*Math.cos(2*Math.PI*(doy-20)/365);const diu=6*Math.cos(2*Math.PI*(o.h-0.5-15)/24);const t=tm+diu;
 const dni=Math.round(o.dni*0.8);const c=Array(35).fill(0);c[0]=loc.year;c[1]=o.m;c[2]=o.d;c[3]=o.h;c[4]=60;c[5]='A7A7';c[6]=t.toFixed(1);c[14]=dni;
 for(let k=7;k<35;k++)if(k!==14)c[k]=0; L.push(c.join(','));});
fs.writeFileSync('synthetic_cairo.epw',L.join('\r\n')+'\r\n');console.log('rows',hours.length);
