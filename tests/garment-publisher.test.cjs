const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),path=require('node:path');
const ready=Promise.all([import('../assets/creator/model.mjs'),import('../assets/publisher/layout.mjs'),import('../scripts/garment-fixture.mjs'),import('../assets/creator/backup.mjs'),import('../assets/publisher/recovery.mjs')]);
const opts={paper:'letter',filename:'Synthetic.pdf',photos:[],cover:'',confirmed:true,contents:true},coverage=Array.from({length:65536},(_,i)=>i);
const setup=async()=>{const [m,p,f,b,r]=await ready;return {m,p,f,b,r,...await f.syntheticGarment()};};
const text=def=>JSON.stringify(def.content);
const check=async(d,p,m,o=opts,records=[],cov=coverage)=>p.preflight(await m.snapshot(d),records,o,cov);
test('frozen family dispatch, chart-free structure, exact sizes/order/shared counts and repeat labels',async()=>{
 const {p,snapshot,draft}=await setup(),before=JSON.stringify(snapshot),doc=p.definition(snapshot,opts),s=text(doc);
 assert.equal(p.templateFor(snapshot),'garment-classic/1.0.0');assert.equal(p.RENDERER,'studio-publisher/0.1.1');assert.match(s,/GARMENT \/ WEARABLE CLASSIC/);assert.doesNotMatch(s,/Reviewed colorwork chart|Chart cells/);
 assert.deepEqual(doc.content.filter(n=>n.tocItem).map(n=>n.text),['Back panel','Assembly and finishing','Front panel']);
 const labels=doc.content.find(n=>n.table).table.body.slice(1).map(r=>r[0]);assert.deepEqual(labels,['Sample C','Sample A','Sample B']);
 assert.match(s,/Sample C: C-only original 0/);assert.match(s,/Sample A: A-only original 0/);assert.match(s,/Sample B: B-only original 0/);assert.match(s,/shared stitch count \(not size-specific\): 17/);assert.match(s,/Repeat Row 1 through Round 1 × 2/);
 draft.type='amigurumi';draft.meta.title='Live edit';assert.equal(JSON.stringify(snapshot),before);assert.equal(p.templateFor(snapshot),'garment-classic/1.0.0');
});
test('optional chart validates fingerprint, directions and symbols; references point to appendix',async()=>{
 const {m,p,f}=await setup(),{draft,snapshot}=await f.syntheticGarment([],true);assert.deepEqual((await p.preflight(snapshot,[],opts,coverage)).errors,[]);const s=text(p.definition(snapshot,opts));assert.match(s,/Supplementary reviewed chart appendix/);assert.match(s,/See supplementary reviewed chart appendix/);assert.match(s,/Directions alternate/);assert.match(s,/Color legend/);
 for(const mutate of [d=>d.chart.fingerprint='0'.repeat(64),d=>d.chart.data.workDirection.first='bad',d=>d.chart.data.palette[0].symbol=d.chart.data.palette[1].symbol]){const d=structuredClone(draft);mutate(d);assert.ok((await check(d,p,m)).errors.length);}
});
test('no sizes, sparse entries, all-common instructions, whitespace and reorder remain advisory without inference',async()=>{
 const {m,p,draft}=await setup(),t=draft.pieces[0].sections[0].steps[0];t.sizeValues={'size-a':'Only A','size-b':'  '};let r=await check(draft,p,m);assert.deepEqual(r.errors,[]);assert.equal(r.warnings.filter(x=>x.includes('some but not all')).length,1);let s=text(p.definition(await m.snapshot(draft),opts));assert.match(s,/Sample A: Only A/);assert.doesNotMatch(s,/Sample B:  /);
 for(const pce of draft.pieces)for(const sec of pce.sections)for(const t of sec.steps)t.sizeValues={};assert.deepEqual((await check(draft,p,m)).warnings,[]);
 draft.sizes=[];r=await check(draft,p,m);assert.deepEqual(r.errors,[]);assert.equal(r.warnings.length,1);s=text(p.definition(await m.snapshot(draft),opts));assert.match(s,/No sizes were entered/);assert.doesNotMatch(s,/one size/i);
});
test('maximum twenty sizes, long notes and ID-bound reordered values preserve every authored character',async()=>{
 const {m,p,draft}=await setup();draft.sizes=Array.from({length:20},(_,i)=>({id:'s-'+i,label:'Size '+i+' '+('long label '.repeat(3)),notes:'Authored measurement note '.repeat(35)})).reverse();const t=draft.pieces[0].sections[0].steps[0];for(const pce of draft.pieces)for(const sec of pce.sections)for(const st of sec.steps)st.sizeValues={};t.sizeValues=Object.fromEntries(draft.sizes.map(s=>[s.id,'Original '+s.id]));assert.deepEqual((await check(draft,p,m)).errors,[]);const s=text(p.definition(await m.snapshot(draft),opts));for(const size of draft.sizes)assert.ok(s.includes(size.label+': Original '+size.id));
});
test('invalid size IDs, duplicate identities and invalid/circular repeats fail closed',async()=>{
 const {m,p,draft}=await setup();for(const mutate of [d=>d.sizes[1].id=d.sizes[0].id,d=>d.pieces[0].sections[0].steps[0].sizeValues.unknown='bad',d=>d.pieces[0].sections[0].steps[2].repeat.from='absent',d=>{const t=d.pieces[0].sections[0].steps[0];t.repeat={from:t.id,to:t.id,times:2};}]){const d=structuredClone(draft);mutate(d);let errors;try{errors=(await check(d,p,m)).errors;}catch(e){errors=[e.message];}assert.ok(errors.length);}
});
test('omitted referenced photo warns without including or numbering; missing/corrupt unselected bytes block',async()=>{
 const {m,p,f}=await setup(),blob=new Blob(['fictional bytes']),desc={id:'synthetic-photo',name:'PRIVATE_FILENAME_SENTINEL',caption:'Fictional caption',mime:'image/png',size:blob.size,hash:await m.digest(await blob.arrayBuffer()),width:1800,height:1200,rights:'author-confirmed'},record={descriptor:desc,blob},b=await f.syntheticGarment([record]);
 let r=await p.preflight(b.snapshot,[record],opts,coverage);assert.deepEqual(r.errors,[]);assert.equal(r.warnings.length,1);const s=text(p.definition(b.snapshot,opts));assert.doesNotMatch(s,/Photograph 1|Section photographs|Fictional caption|PRIVATE_FILENAME/);
 r=await p.preflight(b.snapshot,[],opts,coverage);assert.ok(r.errors.some(x=>x.includes('authoring photograph')));r=await p.preflight(b.snapshot,[{descriptor:desc,blob:new Blob(['corrupted bytes'])}],opts,coverage);assert.ok(r.errors.some(x=>x.includes('integrity')));
});
test('missing chart/photo attachment, font, settings and confirmation blockers retain recovery guidance',async()=>{
 const {m,p,r,draft}=await setup();for(const attach of ['chart','missing-photo']){draft.pieces[0].sections[0].attachments=[attach];assert.ok((await check(draft,p,m)).errors.some(x=>x.includes('missing attachment')));}draft.pieces[0].sections[0].attachments=[];
 const res=await check(draft,p,m,{...opts,paper:'bad',filename:'../bad.pdf',confirmed:false},[],[]);for(const x of ['Letter or A4','filename','Confirm','embedded font'])assert.ok(res.errors.some(e=>e.includes(x)));for(const err of res.errors)assert.notEqual(r.recoveryFor(err).kind,'general');
 draft.type='amigurumi';assert.equal(p.templateFor(await m.snapshot(draft)),null);assert.ok((await check(draft,p,m)).errors.some(x=>x.includes('Amigurumi')));assert.throws(()=>p.definition({content:draft},opts),/Unsupported/);
});
test('schema-1 backup restore-as-copy preserves original snapshot identity and eligibility',async()=>{
 const {m,p,b,draft,snapshot}=await setup(),bytes=await b.encodeBackup({draft,snapshots:[snapshot],images:[]}),decoded=await b.decodeBackup(bytes),copy=b.restoreCopy(decoded);
 assert.notEqual(copy.draft.id,snapshot.content.id);assert.equal(copy.snapshots[0].hash,snapshot.hash);assert.equal(copy.draft.schema,1);assert.deepEqual((await p.preflight(copy.snapshots[0],[],opts,coverage)).errors,[]);assert.deepEqual(p.definition(copy.snapshots[0],opts).content,p.definition(snapshot,opts).content);await m.validateSnapshot(snapshot);
});
test('Graph preflight decisions and complete definition/layout callbacks equal accepted baseline',async()=>{
 const {m,p}=await setup(),{syntheticPublication}=await import('../scripts/publisher-fixture.mjs');
 let old=fs.readFileSync(path.join(__dirname,'../assets/publisher/layout.mjs'),'utf8');for(const [current,previous]of require('./garment-preservation-allowances.json')['assets/publisher/layout.mjs']){assert.equal(old.split(current).length-1,1);old=old.replace(current,previous);}
 assert.equal(require('node:crypto').createHash('sha256').update(old).digest('hex'),'54b2dabe8eabf140db221cd8c05b18b5aaef21cfeed275b50e10010de227cd05','accepted baseline layout hash');
 old=old.replaceAll("'./contrast.mjs'",JSON.stringify(pathToFileURL(path.resolve(__dirname,'../assets/publisher/contrast.mjs')).href)).replaceAll("'../creator/publication-readiness.mjs'",JSON.stringify(pathToFileURL(path.resolve(__dirname,'../assets/creator/publication-readiness.mjs')).href)).replaceAll("'../creator/model.mjs'",JSON.stringify(pathToFileURL(path.resolve(__dirname,'../assets/creator/model.mjs')).href));const baseline=await import('data:text/javascript;base64,'+Buffer.from(old).toString('base64'));
 const {draft}=await syntheticPublication();const mutations=[()=>{},d=>d.chart=null,d=>d.meta.title='',d=>d.meta.designer='',d=>d.meta.description='',d=>d.meta.designer='X'.repeat(121),d=>d.pieces=[],d=>d.chart.fingerprint='0'.repeat(64),d=>d.chart.data.workDirection.first='invalid',d=>d.chart.data.palette[0].symbol='',d=>d.chart.data.palette[1].symbol=d.chart.data.palette[0].symbol,d=>d.pieces[0].sections[0].attachments=['missing']];
 for(const mutate of mutations){const d=structuredClone(draft);mutate(d);const s=await m.snapshot(d);for(const o of [opts,{...opts,confirmed:false,filename:'../bad.pdf',paper:'bad',photos:['unknown'],cover:'other'}])assert.deepEqual(await p.preflight(s,[],o,coverage),await baseline.preflight(s,[],o,coverage));}
 for(const paper of ['letter','a4'])for(const contents of [false,true]){const s=await m.snapshot(draft),o={...opts,paper,contents},a=p.definition(s,o),b=baseline.definition(s,o);assert.equal(JSON.stringify(a),JSON.stringify(b));for(const n of [1,2,40]){assert.deepEqual(a.header(n),b.header(n));assert.deepEqual(a.footer(n,40),b.footer(n,40));}for(const h of [0,1,2,3])for(const following of [[],[{}]])assert.equal(a.pageBreakBefore({headlineLevel:h},following),b.pageBreakBefore({headlineLevel:h},following));}
});

test('Graph selection/integrity and glyph decisions equal baseline, including unselected corruption',async()=>{
 const {m,p}=await setup(),{syntheticPublication}=await import('../scripts/publisher-fixture.mjs');
 let old=fs.readFileSync(path.join(__dirname,'../assets/publisher/layout.mjs'),'utf8');for(const [a,b]of require('./garment-preservation-allowances.json')['assets/publisher/layout.mjs'])old=old.replace(a,b);
 for(const [a,b]of [["'./contrast.mjs'",'../assets/publisher/contrast.mjs'],["'../creator/publication-readiness.mjs'",'../assets/creator/publication-readiness.mjs'],["'../creator/model.mjs'",'../assets/creator/model.mjs']])old=old.replaceAll(a,JSON.stringify(pathToFileURL(path.resolve(__dirname,b)).href));const baseline=await import('data:text/javascript;base64,'+Buffer.from(old).toString('base64'));
 const blob=new Blob(['Fictional bytes']),desc={id:'photo-qa',name:'Synthetic',caption:'Original caption',mime:'image/png',size:blob.size,hash:await m.digest(await blob.arrayBuffer()),width:300,height:300,rights:'author-confirmed'},rec={descriptor:desc,blob},b=await syntheticPublication([rec]);
 for(const records of [[],[rec],[{descriptor:desc,blob:new Blob(['Corrupt'])}]])for(const selected of [[],['photo-qa']])for(const cov of [coverage,[]]){const o={...opts,photos:selected};assert.deepEqual(await p.preflight(b.snapshot,records,o,cov),await baseline.preflight(b.snapshot,records,o,cov));}
 for(const paper of ['letter','a4']){const o={...opts,paper,photos:['photo-qa'],cover:'photo-qa'},images={'photo-qa':{data:'data:image/png;base64,synthetic-placeholder'}};assert.equal(JSON.stringify(p.definition(b.snapshot,o,images)),JSON.stringify(baseline.definition(b.snapshot,o,images)));}
});
