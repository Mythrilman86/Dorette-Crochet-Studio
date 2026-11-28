const test=require('node:test'),assert=require('node:assert/strict');
const load=()=>import('../assets/publisher/recovery.mjs');
test('filename, paper, cover and confirmation errors identify their existing controls',async()=>{
 const {recoveryFor:r}=await load();for(const [message,target]of [
  ['Use a PDF filename without paths, reserved names, or special file characters.','filename'],['Choose Letter or A4 paper.','paper'],
  ['Select the cover photograph for publication as well.','cover'],['Confirm the frozen text, chart directions, legend and author-provided colorwork information.','confirmed']
 ]){assert.equal(r(message).kind,'publisher');assert.equal(r(message).target,target);assert.equal(r(message).href,undefined);}
});
test('photo-selection errors guide to selection without changing anything',async()=>{
 const {recoveryFor:r}=await load();for(const s of ['Select at most 20 publication photographs.','Select photographs belonging to this frozen snapshot only.','Selected authoring masters exceed 50 MiB. Select fewer photographs.'])assert.equal(r(s).target,'publicationPhotos');
});
test('authored-content errors require a newly reviewed snapshot rather than editing the old one',async()=>{
 const {recoveryFor:r}=await load();for(const s of ['Add a pattern title.','Add the designer name to a new reviewed snapshot.','Add a pattern description to a new reviewed snapshot.','Shorten the designer name to 120 characters for the publication header and footer.','Add written instructions and freeze a new reviewed snapshot.']){const g=r(s);assert.equal(g.kind,'creator');assert.equal(g.href,'./pattern-creator.html#review');assert.equal(g.target,undefined);assert.match(g.help,/NEW reviewed snapshot/);assert.match(g.help,/Existing snapshots are not edited/);}
});
test('chart directions and symbols explain deliberate Studio correction and refresh',async()=>{
 const {recoveryFor:r}=await load();for(const s of ['Review chart row directions and freeze a new snapshot.','Use one or two readable characters for each chart symbol before freezing.','Give each chart color a distinct symbol before freezing.']){assert.match(r(s).help,/original Studio chart/);assert.match(r(s).help,/deliberately/);assert.match(r(s).help,/NEW reviewed snapshot/);}
});
test('font and instruction issues use section guidance without invented field links',async()=>{
 const {recoveryFor:r}=await load();for(const s of ['The embedded font cannot print these characters: 🦄 . Edit the author text or use a future approved font pack.','An instruction has no text (fictional).','A section has a missing attachment.','An instruction has a missing attachment.','A repeat contains a circular reference.','Repeat range must reference ordered steps in the same section.','Size labels must be nonempty and distinct.','Graph pattern has no reviewed chart.']){assert.equal(r(s).kind,'creator');assert.equal(r(s).target,undefined);}
});
test('missing or corrupt assets and snapshot integrity failures use complete-backup guidance',async()=>{
 const {recoveryFor:r}=await load();for(const s of ['Missing image: Synthetic','A selected photograph failed its integrity check. Restore a complete backup.','Missing or invalid publication photograph.','Publication photograph checksum mismatch.','Frozen snapshot checksum mismatch.','Invalid frozen snapshot.','The reviewed chart fingerprint does not match its content.']){const g=r(s);assert.equal(g.kind,'recovery');assert.equal(g.href,'./pattern-creator.html#backups');assert.match(g.help,/complete .deepattern/);assert.equal(g.target,undefined);}
});
test('generation budgets direct deliberate smaller-publication recovery',async()=>{
 const {recoveryFor:r}=await load();for(const s of ['Prepared photographs exceed the 12 MB memory budget. Select fewer photographs.','PDF exceeds the 18 MB safety margin below Etsy’s current 20 MB per-file limit. Select fewer or smaller photographs.','Generation took longer than 120 seconds. Try fewer photographs or a smaller publication.','The PDF worker could not finish. Try fewer photographs.']){const g=r(s);assert.equal(g.target,'publicationPhotos');assert.match(g.help,/No automatic retry/);}
 assert.match(r('This document exceeds 250 pages. Split it into reviewed publications.').help,/does not automatically split/);
 assert.match(r('Text overflow on page 4. Shorten an unbroken heading or instruction.').help,/NEW reviewed snapshot/);
});
test('photo preparation failures preserve masters and avoid unsafe automatic repair',async()=>{
 const {recoveryFor:r}=await load();for(const s of ['Photograph exceeds the safe decoding limit.','Photograph could not be sanitized.','Photograph could not be prepared.']){assert.equal(r(s).href,'./pattern-creator.html#backups');assert.match(r(s).help,/Preserve the authoring master/);}
});
test('unsupported families and absent snapshots require deliberate selection',async()=>{
 const {recoveryFor:r}=await load();assert.match(r('Choose a Graph / Colorwork snapshot for this first template.').help,/does not publish Garment or Amigurumi/);assert.match(r('Selected snapshot was not found. Return to Creator and choose a frozen snapshot.').help,/does not substitute/);
});
test('unknown messages and object-prototype names fail to text-only guidance',async()=>{
 const {recoveryFor:r}=await load();for(const s of ['Unknown decoder issue','__proto__','constructor',null,undefined]){assert.equal(r(s).kind,'general');assert.equal(r(s).target,undefined);assert.equal(r(s).href,undefined);}
});
test('guidance records cannot be mutated to change subsequent mappings',async()=>{
 const {recoveryFor:r}=await load();const msg='Choose Letter or A4 paper.',g=r(msg);g.target='unknown';assert.equal(r(msg).target,'paper');
});
