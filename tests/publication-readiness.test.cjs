const test=require('node:test'),assert=require('node:assert/strict');
const modules=Promise.all([import('../assets/creator/publication-readiness.mjs'),import('../assets/creator/model.mjs'),import('../assets/publisher/layout.mjs'),import('../scripts/publisher-fixture.mjs'),import('../assets/creator/backup.mjs')]);
const setup=async()=>{const [r,m,p,f,b]=await modules;return {r,m,p,b,...await f.syntheticPublication()};};
const options={paper:'letter',filename:'synthetic.pdf',photos:[],confirmed:true};
const coverage=Array.from({length:65536},(_,i)=>i);
test('complete Graph content has no early blockers and remains eligible in Publisher',async()=>{
 const {r,p,draft,snapshot}=await setup(),before=JSON.stringify(draft);
 const result=await r.assessReadiness(draft,new Set());assert.equal(result.graph,true);assert.deepEqual(result.errors,[]);assert.deepEqual(result.warnings,[]);
 assert.deepEqual((await p.preflight(snapshot,[],options,coverage)).errors,[]);assert.equal(JSON.stringify(draft),before);
});
test('missing designer and description name their exact existing editing controls',async()=>{
 const {r,m,p,draft}=await setup();draft.meta.designer=' ';draft.meta.description='';
 const result=await r.assessReadiness(draft,new Set());assert.deepEqual(result.errors.map(i=>i.target),['creator-meta-designer','creator-meta-description']);
 const actual=await p.preflight(await m.snapshot(draft),[],options,coverage);assert.deepEqual(actual.errors,result.errors.map(i=>i.message));
});
test('existing designer length limit is reused, without requiring additional author fields',async()=>{
 const {r,draft}=await setup();draft.meta.designer='X'.repeat(121);assert.match((await r.assessReadiness(draft,new Set())).errors[0].message,/120/);
 draft.meta.designer='X'.repeat(120);draft.meta.materials=draft.meta.gauge=draft.meta.dimensions=draft.meta.technique='';
 const result=await r.assessReadiness(draft,new Set());assert.deepEqual(result.errors,[]);assert.equal(result.recommendations.length,4);assert.ok(result.recommendations.every(i=>i.target.startsWith('creator-meta-')));
});
test('missing title, chart and written instructions guide to the corresponding sections',async()=>{
 const {r,draft}=await setup();draft.meta.title='';draft.chart=null;draft.pieces=[];
 const result=await r.assessReadiness(draft,new Set());assert.deepEqual(result.errors.map(i=>i.target),['creator-meta-title','photos','instructions']);
});
test('missing text and invalid repeat relationships reuse structural review',async()=>{
 const {r,draft}=await setup();const steps=draft.pieces[0].sections[0].steps;steps[0].text='';steps[2].repeat.from='absent';
 const result=await r.assessReadiness(draft,new Set());assert.ok(result.errors.some(i=>i.message.startsWith('An instruction has no text')));assert.ok(result.errors.some(i=>i.message.startsWith('Repeat range')));assert.ok(result.errors.every(i=>i.target==='instructions'));
});
test('broken attachments and missing image records point to authoring controls',async()=>{
 const {r,draft}=await setup();draft.pieces[0].sections[0].attachments=['missing-photo'];draft.images=[{id:'photo-a',name:'Synthetic',caption:'',mime:'image/png',size:10,hash:'a'.repeat(64),width:1,height:1,rights:'author-confirmed'}];
 const result=await r.assessReadiness(draft,new Set());assert.ok(result.errors.some(i=>i.target==='instructions'));assert.ok(result.errors.some(i=>i.target==='imageList'));
});
test('chart fingerprint, directions and distinct readable symbols remain publication blockers',async()=>{
 const {r,p,m,draft}=await setup();draft.chart.data.workDirection={first:'invalid',alternate:1};draft.chart.data.palette[0].symbol='';draft.chart.data.palette[1].symbol='';
 const result=await r.assessReadiness(draft,new Set());assert.equal(result.errors.length,4);assert.ok(result.errors.every(i=>i.target==='photos'));
 assert.deepEqual((await p.preflight(await m.snapshot(draft),[],options,coverage)).errors,result.errors.map(i=>i.message));
});
test('large-chart warning does not block valid work or Publisher eligibility',async()=>{
 const {r,m,p,draft}=await setup();draft.chart.data.cols=60;draft.chart.data.rows=300;draft.chart.data.cells=Array(18000).fill(0);draft.chart.fingerprint=await m.digest(m.jsonBytes({data:draft.chart.data,yarn:draft.chart.yarn}));
 const result=await r.assessReadiness(draft,new Set());assert.deepEqual(result.errors,[]);assert.equal(result.warnings.length,1);
 const actual=await p.preflight(await m.snapshot(draft),[],options,coverage);assert.deepEqual(actual.errors,[]);assert.deepEqual(actual.warnings,result.warnings.map(i=>i.message));
});
test('review does not mutate drafts, snapshots or editable backup contents',async()=>{
 const {r,m,b,draft,snapshot}=await setup();const bundle={draft,snapshots:[snapshot],images:[]};
 const before=Buffer.from(await (await b.encodeBackup(bundle)).arrayBuffer()),json=JSON.stringify(bundle);await r.assessReadiness(draft,new Set());await m.validateSnapshot(snapshot);
 assert.equal(JSON.stringify(bundle),json);assert.deepEqual(Buffer.from(await (await b.encodeBackup(bundle)).arrayBuffer()),before);
});
test('malformed drafts fail closed with no broken editing link',async()=>{
 const {r,draft}=await setup();draft.pieces[0].sections[0].steps[0].count=-1;
 const result=await r.assessReadiness(draft,new Set());assert.equal(result.errors.length,1);assert.equal(result.errors[0].target,null);assert.match(result.errors[0].location,/validation failed/);
});
test('Garment uses shared authored-content review; Amigurumi remains unsupported',async()=>{
 const {r,m,p,draft}=await setup();draft.type='garment';draft.chart=null;
 const result=await r.assessReadiness(draft,new Set());assert.equal(result.garment,true);assert.deepEqual(result.errors,[]);assert.deepEqual((await p.preflight(await m.snapshot(draft),[],options,coverage)).errors,[]);
 draft.type='amigurumi';assert.equal((await r.assessReadiness(draft,new Set())).garment,false);assert.ok((await p.preflight(await m.snapshot(draft),[],options,coverage)).errors.some(e=>e.includes('Amigurumi')));
});
test('Publisher remains authoritative after a clear draft-content check',async()=>{
 const {r,p,snapshot,draft}=await setup();assert.deepEqual((await r.assessReadiness(draft,new Set())).errors,[]);
 const result=await p.preflight(snapshot,[],{paper:'bad',filename:'../invalid.pdf',photos:[],confirmed:false},[]);
 for(const word of ['Letter or A4','filename','Confirm','embedded font'])assert.ok(result.errors.some(e=>e.includes(word)),word);
});
