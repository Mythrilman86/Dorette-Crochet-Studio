// Existing Creator fixture/probe and Playwright approach; disposable storage only.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),root=path.resolve(__dirname,'..');
const out=path.resolve(process.env.STUDIO_TEST_OUTPUT||'publication-test-output');fs.mkdirSync(out,{recursive:true});
const server=http.createServer((req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname,file=path.resolve(root,'.'+(name==='/'?'/index.html':name));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
 res.setHeader('Content-Type',({'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json'})[path.extname(file)]||'application/octet-stream');
 if(name==='/assets/creator/ui.mjs'){res.end(fs.readFileSync(file,'utf8').replace('(async()=>{try{store=',"window.creatorProbe=source=>eval(source);\n(async()=>{try{store="));return;}
 fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.STUDIO_TEST_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
 const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage(),errors=[],checks=[];
 page.on('pageerror',e=>errors.push(e.message));
 const probe=s=>page.evaluate(s=>window.creatorProbe(s),s);
 const check=async()=>{await page.locator('#runReview').click();await page.waitForFunction(()=>document.querySelector('#reviewResults h3')&&!document.querySelector('#editor').disabled);};
 await page.goto(base+'/pattern-creator.html');await page.waitForFunction(()=>window.creatorProbe&&document.querySelector('#saveState').textContent.includes('ready'));
 const seed=await page.evaluate(async()=>{const {syntheticPublication}=await import('./scripts/publisher-fixture.mjs'),{openCreator}=await import('./assets/creator/store.mjs');const b=await syntheticPublication(),st=await openCreator(),saved=await st.save(b.draft,0,{snapshot:b.snapshot});st.db.close();return {id:saved.id,snapshot:JSON.stringify(b.snapshot)};});
 await probe('open('+JSON.stringify(seed.id)+')');await check();
 assert.match(await page.locator('.readiness-summary').textContent(),/No draft-content blockers/);assert.match(await page.locator('#reviewResults').textContent(),/Publisher remains authoritative/);
 await page.locator('#reviewResults').screenshot({path:path.join(out,'Readiness-complete-1440.png')});checks.push('complete Graph guidance and limitations');
 await page.locator('#creator-meta-designer').fill('');await page.locator('#creator-meta-description').fill('');await check();
 assert.match(await page.locator('.readiness-summary').textContent(),/2 blocking issues/);
 const designerLink=page.locator('#reviewResults a').filter({hasText:'Designer name / brand'});await designerLink.focus();await page.keyboard.press('Enter');
 assert.equal(await page.evaluate(()=>document.activeElement.id),'creator-meta-designer');checks.push('missing fields and keyboard edit guidance');
 for(const width of [390,820,1440]){
  await page.setViewportSize({width,height:1000});await page.locator('#reviewResults').scrollIntoViewIfNeeded();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.ok(await page.locator('#reviewResults a').evaluateAll(links=>links.every(a=>{const r=a.getBoundingClientRect();return r.width>0&&r.height>=44&&r.left>=0&&r.right<=innerWidth+1;})));
  await page.locator('#reviewResults').screenshot({path:path.join(out,'Readiness-missing-'+width+'.png')});
 }
 checks.push('390/820/1440 layouts and visible 44px guidance targets');
 await page.locator('#creator-meta-designer').fill('Synthetic Author');assert.match(await page.locator('#reviewResults').textContent(),/Draft changed/);
 await page.waitForFunction(()=>window.creatorProbe('!dirty'));assert.equal(await probe('(async()=>(await store.get(draft.id)).meta.designer)()'),'Synthetic Author');checks.push('stale guidance clears and ordinary edits persist');
 await probe("(async()=>{draft.meta.description='Synthetic description';for(const k of ['materials','gauge','dimensions','technique'])draft.meta[k]='';draft.chart.data.cols=60;draft.chart.data.rows=300;draft.chart.data.cells=Array(18000).fill(0);draft.chart.fingerprint=await digest(new TextEncoder().encode(JSON.stringify({data:draft.chart.data,yarn:draft.chart.yarn})));changed();render();await save();})()");
 await check();assert.match(await page.locator('.readiness-summary').textContent(),/No draft-content blockers/);assert.match(await page.locator('#reviewResults').textContent(),/large chart will be tiled/);assert.match(await page.locator('#reviewResults').textContent(),/Author recommendations — do not block/);
 assert.equal(await page.locator('#freezeDraft').isEnabled(),true);assert.equal(await page.locator('#snapshotReviewed').isChecked(),false);
 await page.setViewportSize({width:820,height:1000});await page.locator('#reviewResults').screenshot({path:path.join(out,'Readiness-warnings-820.png')});checks.push('nonblocking warnings and recommendations without automatic freeze');
 const before=await probe("(async()=>{const b=await bundle();return {snapshot:JSON.stringify(b.snapshots[0]),count:b.snapshots.length,backup:await digest(await(await encodeBackup(b)).arrayBuffer())};})()");
 await check();const after=await probe("(async()=>{const b=await bundle();return {snapshot:JSON.stringify(b.snapshots[0]),count:b.snapshots.length,backup:await digest(await(await encodeBackup(b)).arrayBuffer())};})()");assert.deepEqual(after,before);assert.equal(after.snapshot,seed.snapshot);assert.equal(after.count,1);checks.push('review leaves snapshot and editable backup byte-identical');
 await probe("(async()=>{window.realSave=store.save.bind(store);store.save=(d,e)=>store.tx(['drafts'],'readwrite',tx=>{tx.objectStore('drafts').put({...d,revision:e+1});tx.abort();});draft.meta.notes='Retain fictional failed-save text';changed();try{await save();}catch{}})()");
 await page.locator('#dismissError').click();await check();assert.equal(await probe("dirty&&draft.meta.notes==='Retain fictional failed-save text'"),true);assert.notEqual(await probe("(async()=>(await store.get(draft.id)).meta.notes)()"),'Retain fictional failed-save text');
 await probe('store.save=window.realSave');await page.locator('#retrySave').click();await page.waitForFunction(()=>window.creatorProbe('!dirty&&!busy'));assert.equal(await probe("(async()=>(await store.get(draft.id)).meta.notes)()"),'Retain fictional failed-save text');checks.push('review preserves failed-save memory and existing retry recovery');
 const later=await page.evaluate(async id=>{const {openCreator}=await import('./assets/creator/store.mjs'),{preflight}=await import('./assets/publisher/layout.mjs');const st=await openCreator(),b=await st.bundle(id);st.db.close();return (await preflight(b.snapshots[0],[],{paper:'invalid',filename:'../bad.pdf',photos:[],confirmed:false},[])).errors;},seed.id);
 assert.ok(later.some(e=>e.includes('filename'))&&later.some(e=>e.includes('Confirm'))&&later.some(e=>e.includes('embedded font')));checks.push('Publisher still rejects export-time problems');
 await page.waitForFunction(()=>document.querySelector('#offlineState').textContent.includes('verified'),null,{timeout:120000});await context.setOffline(true);await page.reload();await page.waitForFunction(()=>window.creatorProbe&&document.querySelector('#saveState').textContent.includes('ready'));
 await probe('open('+JSON.stringify(seed.id)+')');await check();assert.match(await page.locator('#reviewResults h3').textContent(),/publication readiness/);checks.push('new readiness module and controls work after offline reload');await context.setOffline(false);
 // The extracted shared check must also load in the actual PDF worker and UI.
 await page.goto(base+'/pattern-publish.html#draft='+seed.id+'&snapshot='+JSON.parse(seed.snapshot).id);await page.waitForFunction(()=>!document.querySelector('#publicationOptions').disabled);
 await page.check('#confirmed');await page.click('#generate');await page.waitForFunction(()=>!document.querySelector('#savePdf').disabled,null,{timeout:120000});
 const receipt=JSON.parse(await page.locator('#receipt').textContent());assert.equal(receipt.snapshotContentHash,JSON.parse(seed.snapshot).hash);assert.equal(receipt.snapshotId,JSON.parse(seed.snapshot).id);checks.push('actual Publisher worker generation and PDF preview still use selected frozen snapshot');
 await page.goto(base+'/pattern-creator.html');await page.waitForFunction(()=>window.creatorProbe&&document.querySelector('#saveState').textContent.includes('ready'));
 await probe("(async()=>{const d=newDraft('garment');d.meta.title='Synthetic garment';draft=await store.save(d,0);revision=draft.revision;dirty=false;snapshots=[];render();})()");await check();assert.match(await page.locator('#reviewResults').textContent(),/does not enable Garment or Amigurumi publication/);checks.push('other-family boundary remains explicit');
 assert.deepEqual(errors,[]);const result={status:'PASS',browser:await browser.version(),scenarioGroups:checks.length,checks,runtimeErrors:errors};fs.writeFileSync(path.join(out,'Readiness-browser-results.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));await context.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
