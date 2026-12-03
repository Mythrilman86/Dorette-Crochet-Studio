"""Local source-bound official Windows/website packager. No network, signing or publication."""
from pathlib import Path
import argparse,subprocess,hashlib,json,zipfile,shutil,re,stat
ROOT=Path(__file__).resolve().parents[1]
BASE='4333c01018ddc31d5f3e4040841eb092e0630669'
PUBLIC='e12567fbcee55f8b31779972fc4f2686f149c4ef'
CHANGES={'release.json','release-config.js','release-notes.html','service-worker.js','docs/release-2.8.0.md','docs/release-2.8.0-installation.md','portable/windows-preview/START HERE.txt','portable/windows-preview/Storage and Backups.txt','scripts/package-web-windows-candidate.py','styles.css','scripts/test-tablet-settings-browser.cjs','scripts/test-all.mjs','scripts/test-build27-browser.cjs','scripts/test-public-upgrade-browser.cjs','scripts/test-favorite-lifecycle-browser.cjs','tests/build27-favorite-wait.test.cjs'}
APPROVED_TABLET_SOURCE={'scripts/test-public-upgrade-browser.cjs': '589e73d5266c02b2187e6de0ec0b5b3b1fc740df584340bf6f17155a70aaa89e', 'styles.css': 'eb9c3a0b58667ba8d29e13aa6ba741ec541c1788beb9bcc61ddde834f05111b2', 'scripts/test-tablet-settings-browser.cjs': '4ace88a08a92bb5922ff8bd64fad9b424b7baf7944b4539c4730727485ce45dd', 'scripts/test-build27-browser.cjs': 'ef434047dc86ee33930a02f469c1fd0246ab1a447e4ca154c9ea7da1146f2ded', 'scripts/test-all.mjs': '5d04e02a680922dfd547bc8bdd62178e37742eb7a5685050da6658cc0557ef19', 'scripts/test-favorite-lifecycle-browser.cjs': '1eaa42d87eab4f8a6d31b2280388c2cc933c931c735e749d1ea52ed7658948b7', 'tests/build27-favorite-wait.test.cjs': 'fe4c7e4fd72e1fc5e85b149801e9fae6b2d697c4126a05ac1c5cbe7c2631d6f9'}
HELPERS=['Launcher.ps1','Server.ps1','UpdateCore.ps1','Stop.ps1',"Open Dee's Studio.cmd","Stop Dee's Studio.cmd"]
def sha(b):return hashlib.sha256(b).hexdigest()
def git(*args):return subprocess.check_output(['git',*args],cwd=ROOT)
def require(ok,message):
 if not ok:raise RuntimeError(message)
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--source-commit',required=True);ap.add_argument('--output',required=True);a=ap.parse_args()
 require(re.fullmatch('[0-9a-f]{40}',a.source_commit),'Exact source SHA required')
 require(git('rev-parse','HEAD').decode().strip()==a.source_commit,'HEAD/source mismatch')
 require(not git('status','--porcelain').strip(),'Source worktree must be clean')
 subprocess.run(['git','merge-base','--is-ancestor',BASE,a.source_commit],cwd=ROOT,check=True)
 changed=set(git('diff','--name-only',BASE,a.source_commit).decode().splitlines());require(changed==CHANGES,'Unexpected preparation source scope')
 for f,pin in APPROVED_TABLET_SOURCE.items():require(sha((ROOT/f).read_bytes())==pin,'Accepted tablet source changed: '+f)
 for f in git('diff','--name-only',BASE,a.source_commit).decode().splitlines():
  if f=='service-worker.js':
   old=git('show',BASE+':'+f).decode().replace('\r\n','\n');new=(ROOT/f).read_text();mask=lambda s:re.sub(r"const CACHE = '[^']+';","const CACHE = '<identity>';",s)
   require(mask(old)==mask(new),'Only offline identity may change after accepted G1')
 native=['mobile/package.json','mobile/package-lock.json','mobile/capacitor.config.json','mobile/android/app/build.gradle','mobile/ios/App/App.xcodeproj/project.pbxproj']
 for f in native:require((ROOT/f).read_bytes()==git('show',BASE+':'+f),'Native metadata changed: '+f)
 release=json.loads((ROOT/'release.json').read_text());config=(ROOT/'release-config.js').read_text()
 require(release['web']['version']==release['version']=='2.8.0' and release['ios'] is None,'Web/iOS metadata mismatch')
 require("version: '2.8.0'" in config and "nativeVersion: '2.7.1'" in config,'Release configuration mismatch')
 helper_pins={}
 for f in HELPERS:
  b=(ROOT/'portable/windows-preview'/f).read_bytes();require(b==git('show',BASE+':portable/windows-preview/'+f)==git('show',PUBLIC+':portable/windows-preview/'+f),'Helper changed: '+f);helper_pins[f]=sha(b)
 tracked=set(filter(None,git('ls-files','-z').decode().split('\0')))
 require(not any(re.search(r'\.(jks|keystore|p12|pfx|pem)$',f,re.I) for f in tracked),'Sensitive file type in source archive')
 expected={f for f in tracked if f.startswith('assets/') or ('/' not in f and Path(f).suffix in ['.js','.css','.html','.pdf','.webmanifest']) or f=='release.json'}
 actual={p.relative_to(ROOT).as_posix() for p in (ROOT/'assets').rglob('*') if p.is_file()}
 actual|={p.name for p in ROOT.iterdir() if p.is_file() and p.suffix in ['.js','.css','.html','.pdf','.webmanifest']};actual.add('release.json')
 require(actual==expected,'Unexpected/missing runtime resource; do not package untracked or ignored files')
 require(all(not (ROOT/f).is_symlink() for f in expected),'Symlink resource')
 out=Path(a.output).resolve();require(not out.exists(),'Output already exists; never reuse a candidate destination')
 require(out!=ROOT and ROOT not in out.parents,'Candidate destination must be outside the source tree')
 subprocess.run(['node','scripts/cache-identity.mjs'],cwd=ROOT,check=True)
 subprocess.run(['node','scripts/build.mjs','web'],cwd=ROOT,check=True)
 built=ROOT/'dist';inventory={p.relative_to(built).as_posix():p for p in built.rglob('*') if p.is_file()};require(set(inventory)==expected,'Built website inventory mismatch')
 for f,p in inventory.items():require(p.read_bytes()==(ROOT/f).read_bytes(),'Built/source bytes mismatch: '+f)
 out.mkdir(parents=True);website=out/'Website';shutil.copytree(built,website);windows=out/'Windows';windows.mkdir();shutil.copytree(website,windows/'www')
 for p in (ROOT/'portable/windows-preview').iterdir():
  require(p.is_file() and not p.is_symlink(),'Unexpected helper directory/link');require(p.relative_to(ROOT).as_posix() in tracked,'Untracked helper');shutil.copyfile(p,windows/p.name)
 metadata={'application':'dees-private-windows-preview','version':'2.8.0','windowsUpdateProtocol':1,'sourceCommit':a.source_commit,'baselineCommit':BASE,'origin':'http://127.0.0.1:17828','releaseCandidate':False,'publicationStatus':'PREPARED FOR STABLE PUBLICATION','nativeAndroidReleaseUnchanged':'2.7.1/code34'}
 (windows/'preview-package.json').write_text(json.dumps(metadata,indent=2)+'\n')
 def manifest(folder):return [{'path':p.relative_to(folder).as_posix(),'bytes':p.stat().st_size,'sha256':sha(p.read_bytes())} for p in sorted(folder.rglob('*')) if p.is_file()]
 webmanifest=manifest(website);winmanifest=manifest(windows)
 (windows/'PACKAGE-MANIFEST.json').write_text(json.dumps({'schema':1,'applicationSourceCommit':a.source_commit,'files':winmanifest},indent=2)+'\n')
 (out/'Website-Manifest.json').write_text(json.dumps({'sourceCommit':a.source_commit,'files':webmanifest},indent=2)+'\n')
 for item in winmanifest:
  p=windows/item['path'];require(p.stat().st_size==item['bytes'] and sha(p.read_bytes())==item['sha256'],'Windows manifest mismatch')
 artifacts=out/'Artifacts';artifacts.mkdir()
 def archive(folder,name):
  with zipfile.ZipFile(artifacts/name,'x',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
   for p in sorted(folder.rglob('*')):
    if p.is_file():z.write(p,p.relative_to(folder).as_posix())
 archive(website,'Dees-Crochet-Studio-2.8.0-Website.zip');archive(windows,'Dees-Crochet-Studio-2.8.0-Windows.zip')
 source=artifacts/'Dees-Crochet-Studio-2.8.0-Source.zip';subprocess.run(['git','archive','--format=zip','--output='+str(source),a.source_commit],cwd=ROOT,check=True)
 for original,name in [('docs/release-2.8.0.md','Release-Notes.md'),('docs/release-2.8.0-installation.md','Install-and-Recovery-Guide.md')]:shutil.copyfile(ROOT/original,artifacts/name)
 records=[]
 for p in sorted(artifacts.iterdir()):
  if p.suffix=='.zip':
   with zipfile.ZipFile(p) as z:
    require(z.testzip() is None,'ZIP CRC failed');require(all(not n.startswith(('/','\\')) and '..' not in Path(n).parts for n in z.namelist()),'Unsafe archive entry')
    if 'Source' not in p.name:require(not any(n.startswith(('tests/','scripts/')) or '/tests/' in n or '/fixtures/' in n or 'BrowserProfile' in n for n in z.namelist()),'Development resource shipped')
  records.append({'filename':p.name,'bytes':p.stat().st_size,'sha256':sha(p.read_bytes()),'sourceCommit':a.source_commit})
 (artifacts/'SHA256SUMS.txt').write_text(''.join(x['sha256']+'  '+x['filename']+'\n' for x in records))
 records.append({'filename':'SHA256SUMS.txt','bytes':(artifacts/'SHA256SUMS.txt').stat().st_size,'sha256':sha((artifacts/'SHA256SUMS.txt').read_bytes()),'sourceCommit':a.source_commit})
 result={'sourceCommit':a.source_commit,'sourceClean':not git('status','--porcelain').strip(),'version':'2.8.0','status':'PREPARED FOR STABLE PUBLICATION','websiteResources':len(webmanifest),'windowsManifestEntries':len(winmanifest),'everySourceBuildAndManifestHashVerified':True,'helpersUnchangedFromG1AndPublic272':helper_pins,'nativeUnchanged':True,'runtimeTestsFixturesPrivateDataExcluded':True,'artifacts':records}
 (out/'Package-Verification.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
if __name__=='__main__':main()
