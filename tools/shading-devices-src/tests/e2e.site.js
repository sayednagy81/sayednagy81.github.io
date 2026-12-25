// Site-page e2e: node tools/shading-devices-src/tests/e2e.site.js  (needs playwright; serves ./dist on :8766 first: cd dist && python3 -m http.server 8766)
const {chromium}=require('playwright');const path=require('path');const OUT=process.env.OUT||'/tmp',URL=process.env.URL||'http://localhost:8766',EPWF=process.env.EPWF||path.resolve(__dirname,'synthetic_cairo.epw');
(async()=>{const b=await chromium.launch();let fails=0;const errs=[];const ck=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok  ',m)};
for(const [name,vp] of [['desktop',{width:1280,height:900}],['mobile',{width:375,height:760}]]){
 for(const lang of ['en','ar']){
  const pg=await b.newPage({viewport:vp});pg.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_|Failed to load/.test(m.text()))errs.push(name+lang+': '+m.text())});pg.on('pageerror',e=>errs.push(name+lang+': '+String(e)));
  await pg.addInitScript(()=>{window.print=()=>{window.__p=1}});
  await pg.goto(URL+(lang==='ar'?'/ar':'')+'/tools/shading-devices/');
  // default: built-in Cairo, no upload needed
  await pg.waitForSelector('#sd .card',{timeout:20000});
  const tag=name+'/'+lang;
  ck(await pg.locator('#sd .card').count()===4,tag+': default Cairo gives 4 facade cards without any upload');
  ck(await pg.locator('#csrc option').count()===12,tag+': 10 cities + upload + manual');
  ck(await pg.evaluate(()=>document.getElementById('advDet').open===false),tag+': advanced settings collapsed by default');
  ck(await pg.locator('#epw').isVisible()===false,tag+': EPW upload hidden for a built-in city');
  ck(await pg.locator('#planSvg polygon').getAttribute('fill')==='#fff',tag+': plan drawn hollow (no solid fill)');
  // every city loads and gives cards
  const ids=await pg.$$eval('#csrc option',o=>o.map(x=>x.value).filter(v=>v!=='epw'&&v!=='manual'));
  const sums=[];
  let prev='';for(const id of ids){await pg.selectOption('#csrc',id);await pg.waitForFunction(p=>{const t=document.getElementById('climSum').textContent;return /UTC/.test(t)&&t!==p&&document.querySelectorAll('#sd .card').length===4},prev,{timeout:15000});prev=await pg.textContent('#climSum');sums.push(id+': '+prev.slice(0,48));}
  ck(new Set(sums.map(x=>x.split(': ')[1])).size===10,tag+': each city shows its own location line');
  ck(sums.length===10,tag+': all 10 cities load ('+ids.join(',')+')');
  if(name==='desktop'&&lang==='en')console.log(sums.join('\n'));
  // aswan is hotter than alexandria: more overheated hours
  await pg.selectOption('#csrc','aswan');await pg.waitForTimeout(900);const a=+(/(\d+) h overheated|(\d+) ساعة حارة/.exec(await pg.textContent('#climSum'))||[])[1]||+(/(\d+) ساعة حارة/.exec(await pg.textContent('#climSum'))||[])[1];
  await pg.selectOption('#csrc','alexandria');await pg.waitForTimeout(900);const x=+(/(\d+) h overheated/.exec(await pg.textContent('#climSum'))||[])[1]||+(/(\d+) ساعة حارة/.exec(await pg.textContent('#climSum'))||[])[1];
  ck(a>x&&x>0,tag+': Aswan has more overheated hours than Alexandria ('+a+' > '+x+')');
  // upload own EPW
  await pg.selectOption('#csrc','epw');await pg.setInputFiles('#epw',EPWF);await pg.waitForSelector('#sd .card');await pg.waitForTimeout(500);
  ck(/SYNTHETIC/.test(await pg.textContent('#climSum')),tag+': own EPW still works');
  await pg.selectOption('#csrc','manual');await pg.waitForTimeout(600);ck(await pg.locator('#sd .card').count()===4,tag+': manual mode works');
  await pg.selectOption('#csrc','cairo');await pg.waitForTimeout(600);
  // shapes
  for(const sh of ['square','U','H','circle']){await pg.selectOption('#pmode',sh);await pg.waitForTimeout(600);}
  ck(await pg.locator('#sd .card').count()===8,tag+': circle gives 8 sector cards');await pg.selectOption('#pmode','rect');await pg.waitForTimeout(500);
  // invalid advanced value opens the appendix (open it once to type, close, then check auto-open)
  await pg.click('#advDet > summary');await pg.fill('#occS','17');await pg.waitForTimeout(500);ck(await pg.locator('#e_occ').isVisible()&&(await pg.textContent('#e_occ')).length>0,tag+': invalid advanced value shows an error inside Appendix A');await pg.click('#advDet > summary');await pg.fill('#occS','8');await pg.waitForTimeout(500);await pg.fill('#occS','8');await pg.waitForTimeout(400);
  // appendices exist and are filled
  ck((await pg.textContent('#appB')).length>200&&(await pg.textContent('#appD')).length>100&&(await pg.textContent('#method')).length>200,tag+': appendices B, C, D filled');
  ck(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),tag+': no horizontal scroll');
  await pg.click('#prBoth');ck(await pg.evaluate(()=>window.__p===1)&&await pg.locator('#report svg.det').count()>=8,tag+': print + drawings');
  if(lang==='ar')ck(await pg.evaluate(()=>document.documentElement.dir)==='rtl',tag+': RTL');
  await pg.screenshot({path:`${OUT}/site2-${name}-${lang}.png`});await pg.close();
 }}
console.log('console/page errors:',errs.length?errs:'none');if(errs.length)fails++;console.log(fails?fails+' FAILED':'e2e ok');await b.close();process.exit(fails?1:0)})();
