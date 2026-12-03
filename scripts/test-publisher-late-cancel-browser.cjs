// Deterministic served-only gates around real Publisher operations. No runtime hooks ship.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {chromium}=require('playwright'),root=path.resolve(__dirname,'..'),out=path.resolve(process.env.STUDIO_TEST_OUTPUT||'publication-test-output');fs.mkdirSync(out,{recursive:true});
const garment=process.env.STUDIO_TEST_FAMILY==='garment';
const reproducing=process.env.STUDIO_EXPECT_CANCELLATION_RACE==='1';
function instrument(source){
 const replacements=[
  ['const settings=()=>',"window.publisherProbe=source=>eval(source);\nconst settings=()=>"],
  ["$('generate').onclick=generate;","$('generate').onclick=()=>{window.lastGeneration=generate();};"],
  ['await preflight(snapshot,records,options,coverage)',"await (async()=>{const result=await preflight(snapshot,records,options,coverage);await window.stageGate('preflight');return result;})()"],
  ['async function generate(){',"const realRenderPage=renderPage;renderPage=async(...args)=>{await realRenderPage(...args);await window.stageGate('preview');};\nasync function generate(){"],
  ['outputSha256:await digest(bytes)',"outputSha256:await (async()=>{const hash=await digest(bytes);await window.stageGate('receipt');return hash;})()"],
  ['pdfjs.getDocument({data:bytes.slice(),isEvalSupported:false})','window.observePdfTask(pdfjs.getDocument({data:bytes.slice(),isEvalSupported:false}))']
 ];
 for(const [old,next]of replacements){assert.equal(source.split(old).length-1,1,old);source=source.replace(old,next);}return source;
}
const server=http.createServer((req,res)=>{const name=new URL(req.url,'http://localhost').pathname,file=path.resolve(root,'.'+name);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
 res.setHeader('Content-Type',({'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json'})[path.extname(file)]||'application/octet-stream');
 if(name==='/assets/publisher/ui.mjs'){res.end(instrument(fs.readFileSync(file,'utf8')));return;}fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const base='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({executablePath:process.env.STUDIO_TEST_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
 const ctx=await browser.newContext({serviceWorkers:'block',acceptDownloads:true}),page=await ctx.newPage(),runtimeErrors=[];page.on('pageerror',e=>runtimeErrors.push(e.message));
 await ctx.addInitScript(()=>{
  window.gateMode=null;window.enteredStage=null;window.pdfTasks=[];
  window.stageGate=async name=>{if(window.gateMode!==name)return;window.enteredStage=name;await new Promise(ok=>window.releaseStage=ok);};
  window.observePdfTask=task=>{const record={destroyed:false},destroy=task.destroy.bind(task);window.pdfTasks.push(record);task.destroy=(...args)=>{record.destroyed=true;return destroy(...args);};return task;};
  const Worker=window.Worker;
  window.Worker=class extends Worker{
   constructor(url,options){super(url,options);this.isPublicationWorker=String(url).endsWith('/assets/publisher/worker.js');this.stopped=false;}
   postMessage(...args){if(this.isPublicationWorker&&window.gateMode==='worker'){window.stageGate('worker').then(()=>{if(!this.stopped)super.postMessage(...args);});}else super.postMessage(...args);}
   terminate(){this.stopped=true;super.terminate();}
  };
 });
 await page.goto(base+'/pattern-creator.html');await page.waitForFunction(()=>document.querySelector('#saveState').textContent.includes('ready'));
 const seed=await page.evaluate(async(family)=>{const {syntheticPublication}=await import('./scripts/publisher-fixture.mjs'),{openCreator}=await import('./assets/creator/store.mjs'),{encodeBackup}=await import('./assets/creator/backup.mjs'),{digest}=await import('./assets/creator/model.mjs');const b=family==='garment'?await(await import('./scripts/garment-fixture.mjs')).syntheticGarment():await syntheticPublication(),st=await openCreator(),saved=await st.save(b.draft,0,{snapshot:b.snapshot}),stored=await st.bundle(saved.id);st.db.close();return {id:saved.id,snapshot:JSON.stringify(b.snapshot),backup:await digest(await(await encodeBackup(stored)).arrayBuffer())};},garment?'garment':'graph');
 const url=base+'/pattern-publish.html#draft='+seed.id+'&snapshot='+JSON.parse(seed.snapshot).id;
 const open=async()=>{await page.goto(url);await page.reload();await page.waitForFunction(()=>window.publisherProbe&&!document.querySelector('#publicationOptions').disabled);await page.check('#confirmed');};
 const state=()=>page.evaluate(()=>window.publisherProbe("({job,options:settings(),id:snapshot.id,hash:snapshot.hash,artifact:!!artifact,receipt:artifact?.receipt||null,savePdf:!$('savePdf').disabled,saveReceipt:!$('saveReceipt').disabled,status:$('exportStatus').textContent,preflight:$('preflight').textContent})"));
 const start=async stage=>{await page.evaluate(s=>{window.gateMode=s;window.enteredStage=null;},stage);await page.click('#generate');await page.waitForFunction(s=>window.enteredStage===s,stage,{timeout:120000});await page.evaluate(()=>{window.oldGeneration=window.lastGeneration;});};
 const cases=[];
 for(const stage of ['worker','preview','receipt','preflight']){
  await open();if(stage==='preflight')await page.fill('#filename','../invalid.pdf');const before=await state();await start(stage);const active=await state();
  assert.equal(await page.locator('#cancel').isEnabled(),true);await page.click('#cancel');const canceled=await state();assert.equal(canceled.job,active.job+1);assert.equal(canceled.artifact,false);assert.equal(canceled.savePdf,false);assert.equal(canceled.saveReceipt,false);assert.match(canceled.status,/Generation canceled/);
  await page.evaluate(async()=>{window.releaseStage();await window.oldGeneration;});const after=await state();
  const safe=!after.artifact&&!after.savePdf&&!after.saveReceipt&&after.status===canceled.status&&!after.preflight;
  const cleanup=await page.evaluate(()=>window.pdfTasks.map(x=>x.destroyed));
  cases.push({stage,cancelExecuted:true,tokenBeforeCancel:active.job,tokenAfterCancel:canceled.job,afterCompletion:{artifact:after.artifact,savePdf:after.savePdf,saveReceipt:after.saveReceipt,status:after.status,preflightVisible:!!after.preflight},safe,pdfTasksDestroyed:cleanup});console.log('CASE',stage,safe?'SAFE':'STALE COMPLETION');
  assert.deepEqual(after.options,before.options);assert.equal(after.id,before.id);assert.equal(after.hash,before.hash);
  if(!reproducing){assert.equal(safe,true,stage+' completion must not revive canceled state');if(['preview','receipt'].includes(stage))assert.ok(cleanup.length&&cleanup.every(Boolean),stage+' abandoned PDF document cleaned up');}
 }
 // An older canceled receipt must not overwrite or destroy a newer deliberate generation.
 let overlap=null;
 if(!reproducing){
  await open();await start('receipt');await page.click('#cancel');await page.evaluate(()=>window.gateMode=null);await page.fill('#filename','Fresh-deliberate-publication.pdf');await page.selectOption('#paper','a4');await page.click('#generate');await page.evaluate(()=>window.lastGeneration);
  const newer=await state();assert.equal(newer.artifact,true);assert.equal(newer.receipt.filename,'Fresh-deliberate-publication.pdf');await page.evaluate(async()=>{window.releaseStage();await window.oldGeneration;});assert.deepEqual(await state(),newer);overlap={newerGenerationPreserved:true,oldPdfTasksDestroyed:await page.evaluate(()=>window.pdfTasks.map(x=>x.destroyed))};assert.equal(overlap.oldPdfTasksDestroyed[0],true);assert.equal(overlap.oldPdfTasksDestroyed.at(-1),false);
  const [pdfDownload]=await Promise.all([page.waitForEvent('download'),page.click('#savePdf')]);await pdfDownload.saveAs(path.join(out,'Late-Cancel-Synthetic.pdf'));const [receiptDownload]=await Promise.all([page.waitForEvent('download'),page.click('#saveReceipt')]);await receiptDownload.saveAs(path.join(out,'Late-Cancel-Synthetic.export.json'));
  const receipt=JSON.parse(fs.readFileSync(path.join(out,'Late-Cancel-Synthetic.export.json'),'utf8')),bytes=fs.readFileSync(path.join(out,'Late-Cancel-Synthetic.pdf'));assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),receipt.outputSha256);assert.equal(receipt.snapshotContentHash,JSON.parse(seed.snapshot).hash);assert.equal(receipt.snapshotId,JSON.parse(seed.snapshot).id);
  const integrity=await page.evaluate(async id=>{const {openCreator}=await import('./assets/creator/store.mjs'),{encodeBackup}=await import('./assets/creator/backup.mjs'),{digest}=await import('./assets/creator/model.mjs');const st=await openCreator(),b=await st.bundle(id);st.db.close();return {snapshot:JSON.stringify(b.snapshots[0]),backup:await digest(await(await encodeBackup(b)).arrayBuffer())};},seed.id);assert.equal(integrity.snapshot,seed.snapshot);assert.equal(integrity.backup,seed.backup);overlap.realExport={bytes:bytes.length,sha256:receipt.outputSha256,snapshotAndBackupUnchanged:true};
 }
 assert.deepEqual(runtimeErrors,[]);
 const result={family:garment?'garment':'graph',mode:reproducing?'BEFORE_FIX_REPRODUCTION':'AFTER_FIX_VERIFICATION',browser:await browser.version(),deterministicGates:true,arbitrarySleeps:false,cases,lateRaceReproduced:cases.some(c=>['preview','receipt'].includes(c.stage)&&!c.safe),overlap,runtimeErrors};
 if(reproducing)assert.equal(result.lateRaceReproduced,true,'baseline must demonstrate the suspected race');
 fs.writeFileSync(path.join(out,reproducing?'Late-Cancel-Before.json':'Late-Cancel-After.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));await ctx.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
