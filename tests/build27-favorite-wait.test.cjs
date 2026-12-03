const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../scripts/test-build27-browser.cjs'),'utf8');
const helper=source.slice(source.indexOf('async function waitForSavedFavorite('),source.indexOf('const server=http.createServer('));
async function check(overrides={}) {
 const id='fictional-favorite',state={activeId:id,organizationBusy:false,studioReadOnly:false,memoryOnly:false,canWrite:true,failedWrites:0,writePending:0,saveTimerPending:false,needsSave:false,favorite:true,...overrides.state};
 const saved={id,favorite:true,...overrides.saved};let dbReads=0,stateReads=0,options;
 const reference={id,favorite:true};const context={assert,window:{editorProbe:expression=>{
  if(expression.startsWith('({activeId'))return ++stateReads>=3?{...state,...overrides.after}:state;
  if(expression==='projects.get("fictional-favorite")')return overrides.replaceReference&&dbReads?{...reference}:reference;
  assert.equal(expression,'dbRequest("readonly",store=>store.get("fictional-favorite"))');
  dbReads++;if(overrides.readError)throw Error('fictional database error');return Promise.resolve(saved);
 }}};
 vm.createContext(context);vm.runInContext(helper+';globalThis.wait=waitForSavedFavorite;',context);
 const page={evaluate:async(fn,arg)=>fn(arg),waitForFunction:async(fn,arg,opts)=>{options=opts;assert.equal(arg,id);const ready=await fn(arg);if(!ready)throw Error('bounded wait did not reach persisted condition');}};
 await context.wait(page,id,1234);assert.equal(options.timeout,1234);return {dbReads};
}
test('Favorite wait requires correct memory and persisted identity with bounded timeout',async()=>assert.equal((await check()).dbReads,1));
test('Favorite wait rejects missing persistence even when in-memory favorite is true',async()=>{
 await assert.rejects(check({saved:{favorite:false}}),/Favorite|Expected values/);
 await assert.rejects(check({saved:{id:'wrong-project'}}),/Favorite|Expected values/);
});
test('Favorite wait rejects incomplete operation, wrong active project and save-lock errors',async()=>{
 for(const state of [{favorite:false},{organizationBusy:true},{activeId:'wrong-project'},{studioReadOnly:true},{memoryOnly:true},{canWrite:false},{failedWrites:1},{writePending:1},{saveTimerPending:true},{needsSave:true}])await assert.rejects(check({state}),/persisted condition/);
});
test('Favorite wait does not conceal database read failure',async()=>await assert.rejects(check({readError:true}),/database error/));

test('Favorite verification rejects an operation restarting during the IndexedDB read',async()=>{
 await assert.rejects(check({after:{organizationBusy:true}}),/fully settled/);
 await assert.rejects(check({after:{favorite:false}}),/fully settled/);
});
test('Favorite verification rejects a replaced Map object during persistence verification',async()=>{
 await assert.rejects(check({replaceReference:true}),/identity changed/);
});
