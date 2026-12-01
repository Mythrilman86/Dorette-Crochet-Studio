import {spawnSync} from 'node:child_process';
import {readdirSync} from 'node:fs';
const status=(args,env=process.env)=>{const r=spawnSync(process.execPath,args,{stdio:'inherit',env});return r.status??1;};
const run=(args,env=process.env)=>{const code=status(args,env);if(code!==0)process.exit(code);};
run(['scripts/cache-identity.mjs']);
run(['scripts/build.mjs','web']);run(['scripts/build.mjs','mobile']);
run(['--test',...readdirSync('tests').filter(n=>n.endsWith('.cjs')).map(n=>'tests/'+n),'experimental/pattern-publisher/core.test.mjs']);
if(!process.argv.includes('--node-only')){
 const diagnosticResults=[];
 for(const suite of ['tablet-settings','build27']){console.log('RUN browser suite: '+suite);const code=status(['scripts/test-'+suite+'-browser.cjs'],suite==='tablet-settings'?{...process.env,STUDIO_TEST_OUTPUT:process.env.STUDIO_TEST_OUTPUT||'publication-test-output'}:process.env);diagnosticResults.push({suite,exitCode:code});console.log('DIAGNOSTIC_SUITE_RESULT '+JSON.stringify({suite,exitCode:code}));if(code===0)console.log('PASS browser suite: '+suite);}
 console.log('DIAGNOSTIC_PAIR_RESULTS '+JSON.stringify(diagnosticResults));
 if(diagnosticResults.some(result=>result.exitCode!==0))process.exit(1);
 for(const suite of ['favorite-lifecycle','protection','backup','written-pattern','experience','editor','creator','publication-readiness','creator-publisher-handoff','build25','build26','cache-failure','public-upgrade','publisher','publisher-recovery','publisher-late-cancel','garment-publisher','publisher-quality','install-timing','rc1']){console.log('RUN browser suite: '+suite);run(['scripts/test-'+suite+'-browser.cjs'],suite==='tablet-settings'?{...process.env,STUDIO_TEST_OUTPUT:process.env.STUDIO_TEST_OUTPUT||'publication-test-output'}:process.env);console.log('PASS browser suite: '+suite);}
 const checked=spawnSync(process.env.STUDIO_TEST_PYTHON||(process.platform==='win32'?'python':'python3'),['scripts/verify-pdfs.py',process.env.STUDIO_TEST_OUTPUT||'publication-test-output'],{stdio:'inherit'});
 if(checked.status!==0)process.exit(checked.status||1);
}else console.log('Browser suites explicitly SKIPPED (--node-only). Use without this flag for full verification.');
