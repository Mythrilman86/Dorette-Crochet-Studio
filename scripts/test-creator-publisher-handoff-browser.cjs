// Reuse the Creator browser suite's served-only probe; no test hooks enter shipped code.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname,file=path.resolve(root,'.'+name);
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
 res.setHeader('Content-Type',({'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json'})[path.extname(file)]||'application/octet-stream');
 if(name==='/assets/creator/ui.mjs'){res.end(fs.readFileSync(file,'utf8').replace('(async()=>{try{store=',"window.creatorProbe=source=>eval(source);\n(async()=>{try{store="));return;}
 fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const base='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({executablePath:process.env.STUDIO_TEST_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
 const ctx=await browser.newContext({serviceWorkers:'block'}),page=await ctx.newPage();
 let unloads=0;page.on('dialog',async d=>{if(d.type()==='beforeunload')unloads++;await d.dismiss();});
 await page.goto(base+'/pattern-creator.html');await page.waitForFunction(()=>window.creatorProbe&&document.querySelector('#saveState').textContent.includes('ready'));
 const seed=await page.evaluate(async()=>{
  const {syntheticPublication}=await import('./scripts/publisher-fixture.mjs'),{openCreator}=await import('./assets/creator/store.mjs');
  const b=await syntheticPublication(),st=await openCreator(),saved=await st.save(b.draft,0,{snapshot:b.snapshot});st.db.close();return {id:saved.id,hash:b.snapshot.hash,snapshot:JSON.stringify(b.snapshot),title:b.draft.meta.title};
 });
 await page.evaluate(id=>window.creatorProbe('open('+JSON.stringify(id)+')'),seed.id);
 const launch=()=>page.getByRole('button',{name:'Open PDF Publisher (Beta)',exact:true});
 // Actual IndexedDB transaction abort: pending edits must stay in memory and no navigation may begin.
 await page.evaluate(()=>window.creatorProbe(`window.realSave=store.save.bind(store);store.save=(d,e)=>store.tx(['drafts'],'readwrite',tx=>{tx.objectStore('drafts').put({...d,revision:e+1});tx.abort();});draft.meta.notes='Unsaved handoff note';changed();document.querySelectorAll('#snapshotList button')[1].click();`));
 await page.waitForFunction(()=>document.querySelector('#creatorError').open);
 assert.equal(unloads,0,'failed save must not attempt to leave Creator');assert.equal(new URL(page.url()).pathname,'/pattern-creator.html');
 assert.equal(await page.evaluate(()=>window.creatorProbe("dirty&&draft.meta.notes==='Unsaved handoff note'")),true);
 assert.equal(await page.evaluate(expected=>window.creatorProbe("(async()=>{const b=await store.bundle(draft.id);return b.draft.meta.notes!=='Unsaved handoff note'&&JSON.stringify(b.snapshots[0])===window.expectedSnapshot;})()".replace('window.expectedSnapshot',JSON.stringify(expected))),seed.snapshot),true);
 await page.locator('#dismissError').click();
 // Revision conflict also blocks navigation and never overwrites the other confirmed revision.
 // The async probe is explicit so all database work completes before clicking.
 await page.evaluate(()=>window.creatorProbe(`(async()=>{store.save=window.realSave;const other=structuredClone(await store.get(draft.id));other.meta.description='Other confirmed edit';await store.save(other,revision);})()`));
 await launch().click();await page.waitForFunction(()=>document.querySelector('#creatorError').open);
 assert.equal(unloads,0);assert.equal(await page.evaluate(()=>window.creatorProbe("(async()=>dirty&&(await store.get(draft.id)).meta.description==='Other confirmed edit')()")),true);
 await page.locator('#dismissError').click();
 // Resolve only synthetic test state, then hold the next save to prove navigation awaits commit.
 await page.evaluate(()=>window.creatorProbe(`(async()=>{dirty=false;await open(draft.id);draft.meta.notes='Committed before Publisher';changed();store.save=async(...args)=>{await new Promise(ok=>window.releaseSave=ok);return window.realSave(...args);};})()`));
 await launch().click();await page.waitForFunction(()=>typeof window.releaseSave==='function');
 assert.equal(new URL(page.url()).pathname,'/pattern-creator.html');
 await page.evaluate(()=>window.releaseSave());await page.waitForURL('**/pattern-publish.html#**');await page.waitForFunction(()=>!document.querySelector('#publicationOptions').disabled);
 assert.equal(unloads,0);assert.ok(page.url().includes('snapshot='+JSON.parse(seed.snapshot).id));
 const persisted=await page.evaluate(async id=>{const {openCreator}=await import('./assets/creator/store.mjs');const st=await openCreator(),b=await st.bundle(id);st.db.close();return {note:b.draft.meta.notes,snapshot:JSON.stringify(b.snapshots[0])};},seed.id);
 assert.equal(persisted.note,'Committed before Publisher');assert.equal(persisted.snapshot,seed.snapshot);assert.ok((await page.locator('#snapshotSummary').textContent()).includes(seed.title));
 await page.check('#confirmed');await page.click('#generate');await page.waitForFunction(()=>!document.querySelector('#savePdf').disabled,null,{timeout:120000});
 const receipt=JSON.parse(await page.locator('#receipt').textContent());assert.equal(receipt.snapshotContentHash,seed.hash);assert.equal(receipt.snapshotId,JSON.parse(seed.snapshot).id);assert.equal(await page.locator('#saveReceipt').isEnabled(),true);
 console.log(JSON.stringify({status:'PASS',transactionAbort:true,revisionConflict:true,pendingEditsRetained:true,awaitedCommit:true,frozenSnapshotUnchanged:true,generatedPdfReceiptMatchesSnapshot:true,browser:await browser.version()},null,2));
 await ctx.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
