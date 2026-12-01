// Focused responsive-layout regression; fresh fictional browser storage only.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.env.STUDIO_TEST_ROOT||path.join(__dirname,'..'));
const out=path.resolve(process.env.STUDIO_TEST_OUTPUT||path.join(root,'tablet-settings-output'));
const baseline=process.env.STUDIO_LAYOUT_BASELINE==='1';
fs.mkdirSync(out,{recursive:true});
const server=http.createServer((req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname,file=path.join(root,name==='/'?'index.html':name);
 if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
 res.setHeader('Content-Type',({'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json'})[path.extname(file)]||'application/octet-stream');
 if(name==='/app.js'){res.end(fs.readFileSync(file,'utf8').replace(/^initialize\(\)\.catch/m,'window.editorProbe=source=>eval(source);\ninitialize().catch'));return;}
 fs.createReadStream(file).pipe(res);
});
const viewports=[['iPad-landscape',1376,1032],['iPad-portrait',1032,1376],['iPad-legacy-landscape',1366,1024],['iPad-legacy-portrait',1024,1366],['tablet-portrait',820,1180],['tablet-minimum',641,960],['Samsung-landscape',1480,924],['desktop',1920,1080],['phone',390,844],['breakpoint-640',640,960],['breakpoint-920',920,1180],['breakpoint-921',921,1180],['breakpoint-900',900,1180],['breakpoint-922',922,1180],['breakpoint-960',960,1180],['breakpoint-1040',1040,1180],['breakpoint-1041',1041,1180],['breakpoint-1450',1450,1032],['breakpoint-1451',1451,1032]];
async function metrics(page){return page.evaluate(()=>{
 const box=n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};};
 const q=s=>document.querySelector(s),i=q('.inspector'),w=q('.workspace');
 const describe=n=>{if(!n)return null;const c=getComputedStyle(n);return {tag:n.tagName,id:n.id,classes:String(n.className).slice(0,180),rect:box(n),scrollWidth:n.scrollWidth,clientWidth:n.clientWidth,styles:Object.fromEntries(['display','position','minWidth','maxWidth','width','overflowX','flex','flexShrink','flexWrap','gap','gridTemplateColumns','whiteSpace','fontFamily','fontSize','fontWeight','lineHeight'].map(k=>[k,c[k]]))};};
 return {innerWidth,bodyWidth:document.body.scrollWidth,overflowPx:Math.max(0,document.documentElement.scrollWidth-innerWidth),devicePixelRatio,screen:[screen.width,screen.height],visualViewport:visualViewport?{width:visualViewport.width,height:visualViewport.height,scale:visualViewport.scale}:null,fontStatus:document.fonts.status,media:Object.fromEntries(['(max-width:920px)','(min-width:921px)','(max-width:1040px)','(pointer:coarse)'].map(q=>[q,matchMedia(q).matches])),panelState:{projects:document.querySelector('#toggleProjects').dataset.hidden,settings:document.querySelector('#toggleSettings').dataset.hidden,bodyClasses:document.body.className},topbar:describe(q('.topbar')),navigation:describe(q('.app-navigation')),headerRight:describe(q('.header-right')),viewport:[innerWidth,innerHeight],documentWidth:document.documentElement.scrollWidth,layout:box(q('.layout')),workspace:box(w),settings:box(i),projects:box(q('.sidebar')),overflowElements:[...document.querySelectorAll('body *')].filter(n=>{const r=n.getBoundingClientRect();return r.width>0&&r.right>innerWidth+1;}).slice(0,32).map(describe),settingsColumns:getComputedStyle(i).columnCount,settingsGridColumn:getComputedStyle(i).gridColumn,settingsOverflow:i.scrollWidth>i.clientWidth+1,chart:box(q('#canvasWrap')),settingsScroll:{client:i.clientHeight,scroll:i.scrollHeight,overflow:getComputedStyle(i).overflowY}};
 });}

async function settleLayout(page){
 await page.evaluate(async()=>{await document.fonts.ready;await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));});
}
async function seedFixture(page,url){
 await page.goto(url);await page.waitForFunction(()=>window.editorProbe&&window.editorProbe('projects.size>0'));
 await page.evaluate(()=>window.editorProbe(`(async()=>{const p=blankProject('IPAD_SETTINGS_270',8,6);p.notes='Fictional tablet layout check';projects.set(p.id,p);await dbRequest('readwrite',s=>s.put(p));selectProject(p.id);return p.id;})()`));
 await page.waitForFunction(()=>window.editorProbe('active.name==="IPAD_SETTINGS_270"'));
}
async function breakpointDiagnostics(browser,results){
 const url='http://127.0.0.1:'+server.address().port+'/';
 async function record(page,label){const m=await metrics(page);m.label=label;results.diagnostics.push(m);console.log('TABLET_LAYOUT_DIAGNOSTIC '+JSON.stringify(m.viewport[0]===921||m.overflowPx>0?m:{label,viewport:m.viewport,documentWidth:m.documentWidth,bodyWidth:m.bodyWidth,overflowPx:m.overflowPx,panelState:m.panelState}));return m;}
 async function pair(page,label){await record(page,label+'/immediate');await settleLayout(page);return record(page,label+'/settled');}
 const direct=await browser.newContext({viewport:{width:921,height:1180},hasTouch:true});
 try{const p=await direct.newPage();await seedFixture(p,url);await pair(p,'A-direct-open-921');await p.screenshot({path:path.join(out,'Chromium-Direct-921.png')});
 const session=await direct.newCDPSession(p);try{await session.send('DOM.enable');await session.send('CSS.enable');const doc=await session.send('DOM.getDocument');results.platformFonts=[];for(const selector of ['.brand strong','.app-navigation','.header-right']){const {nodeId}=await session.send('DOM.querySelector',{nodeId:doc.root.nodeId,selector});if(nodeId)results.platformFonts.push({selector,...await session.send('CSS.getPlatformFontsForNode',{nodeId})});}console.log('TABLET_PLATFORM_FONTS '+JSON.stringify(results.platformFonts));}finally{await session.detach();}
 }finally{await direct.close();}
 const sequence=await browser.newContext({viewport:{width:900,height:1180},hasTouch:true});
 try{const p=await sequence.newPage();await seedFixture(p,url);
 for(const width of [900,920,921,922,960,1024,1032,1376]){await p.setViewportSize({width,height:1180});await p.waitForFunction(w=>innerWidth===w,width);
 if(width===921)await pair(p,'B-resize-920-to-921-Projects-hidden');
 await p.evaluate(w=>{const b=document.querySelector('#toggleProjects');if((b.dataset.hidden==='1')!==(w<=920))b.click();},width);
 await pair(p,(width===921?'C-Projects-hidden-to-shown-921':'sequence-'+width));
 }
 }finally{await sequence.close();}
}

async function run(browser,engine){
 const context=await browser.newContext({viewport:{width:1376,height:1032},hasTouch:true}),page=await context.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const results={engine,version:browser.version(),baselineCaptureOnly:baseline,viewports:[],checks:[],diagnostics:[],rendering:{platform:process.platform,headless:true,hasTouch:true,deviceScaleFactor:1,playwright:require('playwright/package.json').version},errors};
 try{
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  await page.waitForFunction(()=>window.editorProbe&&window.editorProbe('projects.size>0'));
  await page.evaluate(()=>window.editorProbe(`(async()=>{const p=blankProject('IPAD_SETTINGS_270',8,6);p.notes='Fictional tablet layout check';projects.set(p.id,p);await dbRequest('readwrite',s=>s.put(p));selectProject(p.id);return p.id;})()`));
  await page.waitForFunction(()=>window.editorProbe('active.name==="IPAD_SETTINGS_270"'));
  const fixture=await page.evaluate(()=>window.editorProbe('JSON.stringify({id:active.id,cols:active.cols,rows:active.rows,cells:active.cells,done:active.done,notes:active.notes})'));
  if(process.env.STUDIO_HEADER_METRIC_STRESS==='1')await page.addStyleTag({content:'@media(min-width:641px) and (max-width:1040px){.topbar .header-right{min-width:414.484375px}.topbar .app-navigation{min-width:414.375px}}'});
  await breakpointDiagnostics(browser,results);
  for(const [name,width,height] of viewports){
   await page.setViewportSize({width,height});await page.evaluate(()=>window.scrollTo(0,0));
   await page.waitForFunction(w=>innerWidth===w,width);
   // Exercise the existing Projects control: drawer closed on narrow screens.
   if(!baseline)await page.evaluate(w=>{const b=document.querySelector('#toggleProjects');if((b.dataset.hidden==='1')!==(w<=920))b.click();},width);
   const m=await metrics(page);m.name=name;results.viewports.push(m);
   if(!baseline){
    if(m.documentWidth>width+1){console.log('TABLET_ASSERTION_FAILURE '+JSON.stringify({name,browser:results.version,rendering:results.rendering,measured:m}));await settleLayout(page);console.log('TABLET_FAILURE_SETTLED '+JSON.stringify(await metrics(page)));await page.screenshot({path:path.join(out,engine+'-Overflow-Failure.png')});}
    assert.ok(m.documentWidth<=width+1,name+' page overflow');
    const header=await page.locator('.topbar').evaluate(n=>{const nodes=[...n.querySelectorAll('button,a,summary')].filter(x=>x.getClientRects().length&&x.checkVisibility({checkVisibilityCSS:true})),rects=nodes.map(x=>x.getBoundingClientRect());return {inside:rects.every(r=>r.x>=-1&&r.right<=innerWidth+1),overlap:rects.some((a,i)=>rects.slice(i+1).some(b=>Math.min(a.right,b.right)-Math.max(a.x,b.x)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)>1)),restoreVisible:n.querySelector('#headerRestore').getClientRects().length>0,nodes:nodes.map((n,i)=>({id:n.id,tag:n.tagName,text:n.textContent.slice(0,55),x:rects[i].x,y:rects[i].y,right:rects[i].right,bottom:rects[i].bottom}))};});if(!header.inside||header.overlap)console.log('HEADER_CONTROL_FAILURE '+JSON.stringify({name,...header}));assert.ok(header.inside&&!header.overlap,name+' header controls must fit without overlap');if(width>640)assert.ok(header.restoreVisible,name+' Restore remains visible');
    if(width>640&&width<=1450){assert.ok(m.settings.x>=m.workspace.right-1,name+' Settings must be right of workspace');assert.ok(m.settings.bottom>m.workspace.y&&m.settings.y<m.workspace.bottom,name+' vertical overlap');assert.ok(m.workspace.width>=width-500,name+' meaningful center width');assert.equal(m.settingsColumns,'auto');assert.ok(!m.settingsOverflow,name+' Settings horizontal clipping');assert.ok(m.chart.width>=100,name+' working chart width');}
    if(width>1450)assert.ok(m.projects.right<=m.workspace.x+1&&m.workspace.right<=m.settings.x+1,name+' desktop columns');
    if(width<=640)assert.ok(m.settings.y>=m.workspace.bottom-1,name+' compact phone flow');
   }
   if(['iPad-landscape','iPad-portrait','desktop','phone'].includes(name)){
    if(!baseline){if(name==='iPad-portrait')await page.locator('#singleChart').click();await page.locator('#fitChart').click();}
    await page.locator('#chartViews').scrollIntoViewIfNeeded();
    await page.screenshot({path:path.join(out,engine+'-'+name+'.png')});
    if(!baseline&&name==='phone'){await page.screenshot({path:path.join(out,engine+'-phone-full-page.png'),fullPage:true});await page.locator('.inspector').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,engine+'-phone-settings.png')});await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(out,engine+'-phone-header.png')});}
    if(!baseline&&name==='iPad-portrait')await page.locator('#dualChart').click();
   }
  }
  if(baseline)return results;
  await page.setViewportSize({width:1032,height:1376});
  const inspector=page.locator('.inspector');
  await page.locator('#chartViews').scrollIntoViewIfNeeded();
  await inspector.evaluate(n=>n.scrollTop=0);
  await inspector.hover();const y=await page.evaluate(()=>scrollY);
  await page.mouse.wheel(0,500);await page.waitForFunction(()=>document.querySelector('.inspector').scrollTop>0);
  assert.equal(await page.evaluate(()=>scrollY),y,'trackpad scroll stays in Settings');
  results.checks.push('independent Settings wheel/trackpad scrolling');
  // Existing section chooser must reach every section, including mode-hidden ones.
  const keys=await page.locator('.inspector>[data-settings-key]').evaluateAll(ns=>ns.map(n=>n.dataset.settingsKey));
  for(const key of keys){
   await inspector.evaluate(n=>n.scrollTop=0);
   await page.locator('#settingsJump').evaluate(n=>n.open=true);
   const entry=page.locator('#jumpSettings button').filter({hasText:await page.locator('[data-settings-key="'+key+'"]').getAttribute('data-settings-label')});
   await entry.first().click();
   const target=page.locator('[data-settings-key="'+key+'"] .settings-section-toggle');
   await target.scrollIntoViewIfNeeded();
   const reachable=await target.evaluate(n=>{const r=n.getBoundingClientRect(),p=n.closest('.inspector').getBoundingClientRect();return r.y>=p.y-1&&r.bottom<=p.bottom+1&&r.x>=p.x&&r.right<=p.right+1;});
   assert.ok(reachable,'reachable section '+key);
   assert.ok(await inspector.evaluate(n=>n.scrollWidth<=n.clientWidth+1),'expanded section stays inside panel '+key);
  }
  results.checks.push('all '+keys.length+' Settings sections reachable through Choose a Section');
  await inspector.evaluate(n=>n.scrollTop=0);
  await page.locator('#customizeSettings').click();
  const first=page.locator('.inspector>[data-settings-key]').first();
  const firstKey=await first.getAttribute('data-settings-key');
  await first.locator('.settings-favorite').click();
  await first.locator('.settings-reorder button[aria-label*="down" i]').click();
  assert.notEqual(await page.locator('.inspector>[data-settings-key]').first().getAttribute('data-settings-key'),firstKey,'section order changed');
  await page.locator('#customizeSettings').click();
  await inspector.evaluate(n=>n.scrollTop=0);await page.locator('#favoriteSettings button').first().click();
  const toggle=page.locator('[data-settings-key="'+firstKey+'"] .settings-section-toggle');
  await toggle.click();assert.equal(await toggle.getAttribute('aria-expanded'),'false');
  const stored=await page.evaluate(()=>localStorage.getItem('studio.settings.layout.v1'));
  results.checks.push('Customize Layout reorder, favorite shortcut, collapse');
  await page.locator('#toggleSettings').click();assert.equal(await inspector.isVisible(),false);
  // Existing View menu provides recovery even while Settings is hidden.
  await page.locator('#toggleSettings').click();assert.equal(await inspector.isVisible(),true);
  await page.locator('#toggleProjects').click();assert.equal(await page.locator('.sidebar').isVisible(),false);
  await page.locator('#toggleProjects').click();assert.equal(await page.locator('.sidebar').isVisible(),true);
  results.checks.push('Show/Hide Settings and Projects');
  await page.locator('#singleChart').click();assert.equal(await page.locator('#singleChart').getAttribute('aria-pressed'),'true');
  await page.locator('#dualChart').click();assert.equal(await page.locator('#dualChart').getAttribute('aria-pressed'),'true');
  await page.locator('#crochetView').click();assert.ok(await page.evaluate(()=>document.body.classList.contains('crochet-view')));
  await page.locator('#crochetView').click();assert.equal(await inspector.isVisible(),true);
  results.checks.push('Single/Dual and Crochet View round-trip');
  await page.reload();await page.waitForFunction(()=>window.editorProbe&&window.editorProbe('active?.name==="IPAD_SETTINGS_270"'));
  assert.equal(await page.evaluate(()=>localStorage.getItem('studio.settings.layout.v1')),stored);
  assert.equal(await page.evaluate(()=>window.editorProbe('JSON.stringify({id:active.id,cols:active.cols,rows:active.rows,cells:active.cells,done:active.done,notes:active.notes})')),fixture);
  assert.equal(await page.locator('[data-settings-key="'+firstKey+'"] .settings-section-toggle').getAttribute('aria-expanded'),'false');
  results.checks.push('reload preserves fictional project and existing layout preferences');
  for(const width of [820,1376,1032,390,1032]){await page.setViewportSize({width,height:width===1376?1032:1376});const m=await metrics(page);assert.ok(m.documentWidth<=width+1,'rotation overflow');if(width>640)assert.ok(m.settings.x>=m.workspace.right-1,'rotation right panel');}
  await page.locator('#toggleSettings').scrollIntoViewIfNeeded();await page.locator('#toggleSettings').focus();await page.keyboard.press('Enter');assert.equal(await inspector.isVisible(),false);await page.keyboard.press('Enter');assert.equal(await inspector.isVisible(),true);
  await page.locator('#toggleSettings').tap();assert.equal(await inspector.isVisible(),false);await page.locator('#toggleSettings').tap();assert.equal(await inspector.isVisible(),true);
  results.checks.push('rotation, keyboard Enter and touch panel recovery');
  assert.deepEqual(errors,[]);return results;
 }finally{fs.writeFileSync(path.join(out,engine+'-Results.json'),JSON.stringify(results,null,2));await context.close();}
}
(async()=>{await new Promise(ok=>server.listen(0,'127.0.0.1',ok));let browser;
 try{browser=await chromium.launch({executablePath:process.env.STUDIO_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const r=await run(browser,'Chromium');console.log(baseline?'BASELINE CAPTURE ONLY':JSON.stringify({status:'PASS',viewports:r.viewports.length,checks:r.checks}));await browser.close();browser=null;
 const available=fs.existsSync(webkit.executablePath());fs.writeFileSync(path.join(out,'WebKit-Availability.json'),JSON.stringify({available,executed:false,limitation:available?'Available; use STUDIO engine follow-up if requested':'No installed Playwright WebKit runtime; no download or physical iPad test performed.'},null,2));
 }finally{if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
})().catch(e=>{fs.writeFileSync(path.join(out,'Failure.txt'),e.stack);console.error(e);process.exitCode=1;});
