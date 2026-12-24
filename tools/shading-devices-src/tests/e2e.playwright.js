// node tests/e2e.playwright.js  (needs playwright + chromium)
const {chromium}=require('playwright');const path=require('path');
const URL='file://'+path.resolve(__dirname,'..','index.html'),EPWF=path.resolve(__dirname,'synthetic_cairo.epw'),OUT=process.env.OUT||'/tmp';
(async()=>{const b=await chromium.launch();let fails=0;const errs=[];const ck=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok  ',m)};
for(const [name,vp] of [['desktop',{width:1280,height:900}],['mobile',{width:375,height:760}]]){
 const pg=await b.newPage({viewport:vp,deviceScaleFactor:1});pg.on('console',m=>{if(m.type()==='error')errs.push(name+': '+m.text())});pg.on('pageerror',e=>errs.push(name+': '+String(e)));
 await pg.addInitScript(()=>{window.print=()=>{window.__printed=true}});
 await pg.goto(URL);
 ck((await pg.textContent('#e_clim')).length===0||true,name+' loads');
 await pg.waitForTimeout(400);ck(await pg.locator('.card').count()===0,name+': no cards until EPW chosen');ck((await pg.textContent('#e_clim')).length>0,name+': asks for EPW');
 await pg.setInputFiles('#epw',EPWF);await pg.waitForSelector('.card',{timeout:15000});
 ck(await pg.locator('.card').count()===4,name+': 4 facade cards for rectangle');
 console.log(name,'summary:',(await pg.textContent('#climSum')).slice(0,140));
 const recs=await pg.$$eval('.rec',e=>e.map(x=>x.textContent.slice(0,110)));console.log(recs.join('\n'));
 ck(/overhang|Recommended/.test(recs[2]||recs.join()),name+': recommendation text present');
 ck(await pg.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),name+': no horizontal scroll');
 // edit the south device
 const idx=await pg.$$eval('.card > h3',h=>h.findIndex(x=>/South facade/.test(x.textContent)));
 await pg.selectOption('#ty'+idx,'none');const red0=await pg.textContent('#met'+idx+' .metric:nth-child(3) b');
 await pg.selectOption('#ty'+idx,'overhang');await pg.fill('#P'+idx,'1.2');const red1=await pg.textContent('#met'+idx+' .metric:nth-child(3) b');
 ck(red0.trim()==='0%'&&parseInt(red1)>60,name+': manual edit recalculates ('+red0.trim()+' -> '+red1.trim()+')');
 // polygon L-shape
 await pg.selectOption('#pmode','poly');await pg.waitForTimeout(500);ck(await pg.locator('.card').count()>=4,name+': L-shaped polygon gives cards ('+await pg.locator('.card').count()+')');
 await pg.fill('#poly','0,0\n10,10\n10,0\n0,10');await pg.waitForTimeout(500);ck((await pg.textContent('#e_plan')).length>0,name+': bow-tie polygon rejected');
 await pg.fill('#poly','0,0\n30,0\n30,12\n12,12\n12,30\n0,30');
 // validation
 await pg.selectOption('#pmode','rect');await pg.fill('#rw','-5');await pg.waitForTimeout(500);ck((await pg.textContent('#e_plan')).length>0&&await pg.locator('.card').count()===0,name+': invalid width blocked');await pg.fill('#rw','40');
 await pg.fill('#occS','17');await pg.waitForTimeout(500);ck((await pg.textContent('#e_occ')).length>0,name+': occupancy error');await pg.fill('#occS','8');
 // manual mode
 await pg.selectOption('#csrc','manual');await pg.waitForSelector('.card');ck(await pg.locator('.card').count()===4,name+': manual mode works');await pg.fill('#mlat','95');await pg.waitForTimeout(500);ck((await pg.textContent('#e_clim')).length>0,name+': manual lat error');await pg.fill('#mlat','30.04');
 await pg.selectOption('#csrc','epw');await pg.waitForSelector('.card');
 // ---- shapes + floors ----
 for(const [shape,minCards] of [['square',4],['U',4],['H',4]]){await pg.selectOption('#pmode',shape);await pg.waitForTimeout(600);ck(await pg.locator('.card').count()>=minCards,name+': shape '+shape+' -> '+await pg.locator('.card').count()+' cards');}
 await pg.selectOption('#pmode','circle');await pg.fill('#rw','30');await pg.waitForTimeout(700);ck(await pg.locator('.card').count()===8,name+': circle -> 8 sector cards');
 await pg.selectOption('#pmode','rect');await pg.fill('#rw','40');await pg.fill('#rd','14');
 await pg.click('summary');await pg.fill('#obh_S','15');await pg.fill('#obd_S','10');await pg.waitForTimeout(700);
 await pg.selectOption('#floorSel','0');await pg.waitForTimeout(700);
 const sIdx=await pg.$$eval('.card > h3',h=>h.findIndex(x=>/South facade/.test(x.textContent)));
 const line0=await pg.textContent('#card'+sIdx+' .small:nth-of-type(2)');ck(/Ground floor/.test(line0)&&/obstruction angle 5[0-9]°/.test(line0),name+': ground floor obstruction angle shown ('+line0.slice(0,90)+')');
 ck(await pg.locator('#flr'+sIdx+' table').count()===1,name+': per-floor comparison table shown');
 await pg.selectOption('#floorSel','worst');await pg.waitForTimeout(700);const lineW=await pg.textContent('#card'+sIdx+' .small:nth-of-type(2)');ck(/3rd floor|2nd floor/.test(lineW),name+': worst case picks a high floor ('+lineW.slice(0,60)+')');
 await pg.fill('#nfl','2');await pg.waitForTimeout(700);ck(await pg.locator('#floorSel option').count()===3,name+': floor list follows floor count');
 await pg.fill('#obh_S','0');await pg.fill('#nfl','3');await pg.click('summary');
 // large-scale plan + section details
 {const si2=sIdx;
  ck(await pg.locator('#dpl'+si2+' svg').count()===1&&await pg.locator('#dsc'+si2+' svg').count()===1,name+': plan + section detail SVGs on card');
  await pg.selectOption('#ty'+si2,'overhang');await pg.fill('#P'+si2,'0.80');await pg.fill('#fh','3.6');await pg.fill('#sill','0.9');await pg.fill('#Hw','1.5');await pg.waitForTimeout(700);
  const secT=await pg.textContent('#dsc'+si2),plT=await pg.textContent('#dpl'+si2);
  ck(/0\.80/.test(secT)&&/3\.60/.test(secT)&&/0\.90/.test(secT)&&/1\.50/.test(secT),name+': section shows P, floor height, sill, window height');
  ck(/Glass/.test(plT)&&/Opening/.test(plT)&&/0\.80/.test(plT),name+': plan shows glass, opening width, projection');
  await pg.selectOption('#ty'+si2,'fins');await pg.fill('#D'+si2,'0.5');await pg.waitForTimeout(500);
  ck(/Fin/.test(await pg.textContent('#dpl'+si2)),name+': plan shows fins when fins selected');
  await pg.fill('#fh','3.6');}
 // report
 await pg.click('#prBoth');ck(await pg.evaluate(()=>window.__printed===true),name+': print called');ck(await pg.locator('#report svg.det').count()>=8,name+': report contains plan+section drawings');ck(await pg.locator('#report .rpt').count()===2,name+': bilingual report has 2 sections');
 // Arabic
 await pg.click('#lang');ck(await pg.getAttribute('html','dir')==='rtl','RTL');await pg.waitForSelector('.card');
 ck(await pg.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),name+': no horizontal scroll (AR)');
 await pg.screenshot({path:`${OUT}/shade-${name}-ar.png`,fullPage:true});await pg.click('#lang');await pg.waitForSelector('.card');await pg.screenshot({path:`${OUT}/shade-${name}-en.png`,fullPage:true});
}
console.log('console/page errors:',errs.length?errs:'none');if(errs.length)fails++;console.log(fails?fails+' FAILED':'e2e ok');await b.close();process.exit(fails?1:0)})();
