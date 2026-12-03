// Presentation only: original error text and validation decisions stay authoritative.
const local=(target,help)=>({kind:'publisher',target,help});
const creator=help=>({kind:'creator',help:help+' Open the relevant saved draft, correct it and explicitly freeze a NEW reviewed snapshot. Existing snapshots are not edited.',href:'./pattern-creator.html#review'});
const restore=help=>({kind:'recovery',help:help+' Keep this Publisher window open. Use a complete .deepattern backup/recovery copy in Creator; verify the restored content before deliberately choosing a snapshot. Nothing is repaired automatically.',href:'./pattern-creator.html#backups'});
const messages={
 'Confirm the frozen garment sizes, measurements, materials, instructions, counts, assembly, selected photos and optional chart.':local('confirmed','Review the frozen garment content and selected photos, then confirm only if you agree. Fit and arithmetic require author review.'),
 'Choose a Graph / Colorwork or Garment / Wearable snapshot. Amigurumi publication is not supported.':creator('Choose a reviewed Graph / Colorwork or Garment / Wearable snapshot. Amigurumi is not supported; no conversion is performed.'),
 'An authoring photograph failed its integrity check. Restore a complete backup, even if the photo is not selected.':restore('A frozen authoring photo is missing or corrupt. Unchecking it cannot waive authoring integrity.'),
 'Rendered template identity mismatch. No export was accepted.':restore('The rendering identity did not match the selected snapshot. Retain the backup and report this failure; no export was accepted.'),
 'Use a PDF filename without paths, reserved names, or special file characters.':local('filename','Edit PDF filename, then check and preview again. Your other options stay selected.'),
 'Choose Letter or A4 paper.':local('paper','Choose US Letter or A4 in Paper size, then check again.'),
 'Confirm the frozen text, chart directions, legend and author-provided colorwork information.':local('confirmed','Review the selected frozen content, then use the publication confirmation checkbox only if you agree.'),
 'Select the cover photograph for publication as well.':local('cover','Choose a cover that is checked under Photographs for this publication, or choose Text-only cover. No selection has been changed for you.'),
 'Select photographs belonging to this frozen snapshot only.':local('publicationPhotos','Review the checked photographs for this snapshot. If an unexpected selection persists, keep your backup and return to Creator; do not substitute another snapshot silently.'),
 'Select at most 20 publication photographs.':local('publicationPhotos','Uncheck photographs until at most 20 remain selected. Your authoring masters and frozen snapshot remain unchanged.'),
 'Selected authoring masters exceed 50 MiB. Select fewer photographs.':local('publicationPhotos','Select fewer photographs here. This does not remove authoring images or edit the frozen snapshot.'),
 'Choose a Graph / Colorwork snapshot for this first template.':{kind:'creator',help:'Choose an existing reviewed Graph / Colorwork snapshot in Creator. This template does not publish Garment or Amigurumi patterns, and this guidance does not convert them.',href:'./pattern-creator.html#review'},
 'Add the designer name to a new reviewed snapshot.':creator('Add Designer name / brand under Project & Materials.'),
 'Shorten the designer name to 120 characters for the publication header and footer.':creator('Shorten Designer name / brand under Project & Materials to the existing 120-character limit.'),
 'Add a pattern description to a new reviewed snapshot.':creator('Add Description under Project & Materials.'),
 'Add a pattern title.':creator('Add Pattern title under Project & Materials.'),
 'Add written instructions and freeze a new reviewed snapshot.':creator('Add written instructions under Instructions / Pieces & Sections.'),
 'Graph pattern has no reviewed chart.':creator('Review the chart link under Photos & Charts.'),
 'The reviewed chart fingerprint does not match its content.':restore('The reviewed chart cannot be verified. Do not edit the frozen record or waive its integrity check.'),
 'Review chart row directions and freeze a new snapshot.':creator('Correct the original Studio chart directions, then deliberately review/refresh the link under Photos & Charts. Authored text is not refreshed automatically.'),
 'Use one or two readable characters for each chart symbol before freezing.':creator('Correct symbols in the original Studio chart, then deliberately review/refresh its link under Photos & Charts.'),
 'Give each chart color a distinct symbol before freezing.':creator('Give colors distinct symbols in the original Studio chart, then deliberately review/refresh its link under Photos & Charts.'),
 'Size labels must be nonempty and distinct.':creator('Review Sizes under Project & Materials.'),
 'A section has a missing attachment.':creator('Review Section photos / chart under Instructions / Pieces & Sections.'),
 'An instruction has a missing attachment.':creator('Review Step attachments under Instructions / Pieces & Sections.'),
 'Repeat range must reference ordered steps in the same section.':creator('Review Repeat from / Repeat through under Instructions / Pieces & Sections.'),
 'A repeat contains a circular reference.':creator('Review repeat relationships under Instructions / Pieces & Sections.'),
 'A selected photograph failed its integrity check. Restore a complete backup.':restore('A selected photo failed verification. Unchecking it does not restore damaged/missing authoring data.'),
 'Missing or invalid publication photograph.':restore('The selected photograph is unavailable or invalid.'),
 'Publication photograph checksum mismatch.':restore('The selected photograph bytes do not match the frozen descriptor.'),
 'Invalid frozen snapshot.':restore('The selected frozen snapshot could not be validated.'),
 'Frozen snapshot checksum mismatch.':restore('Frozen content failed its checksum check. Do not normalize or overwrite it.'),
 'Selected snapshot was not found. Return to Creator and choose a frozen snapshot.':{kind:'creator',help:'Open the relevant saved draft and deliberately choose an existing reviewed snapshot, or freeze a NEW one after author review. This window does not substitute a different snapshot.',href:'./pattern-creator.html#review'}
};
export function recoveryFor(message){
 message=typeof message==='string'?message:'';
 if(Object.hasOwn(messages,message))return {...messages[message]};
 if(message.startsWith('The embedded font cannot print these characters: '))return creator('Edit the unsupported text in the draft. The frozen snapshot and embedded font are not changed by this message.');
 if(message.startsWith('An instruction has no text ('))return creator('Complete Instruction text under Instructions / Pieces & Sections.');
 if(message.startsWith('Missing image: '))return restore('An authoring image record is missing; selecting fewer publication photos does not restore it.');
 if(message.startsWith('Text overflow on page '))return creator('Review long unbroken headings or instructions and shorten/split the authored text. Do not treat a clipped preview as a valid export.');
 if(message==='Prepared photographs exceed the 12 MB memory budget. Select fewer photographs.'||message.startsWith('PDF exceeds the 18 MB safety margin')||message==='The PDF worker could not finish. Try fewer photographs.'||message.startsWith('Generation took longer than 120 seconds.'))return {kind:'recovery',target:'publicationPhotos',help:'Try a smaller publication by selecting fewer photographs, then explicitly generate again. If authoring images or instructions must change, use Creator and freeze a NEW reviewed snapshot. No automatic retry or selection change occurred.'};
 if(message==='This document exceeds 250 pages. Split it into reviewed publications.')return creator('Use smaller separately reviewed publications; this Publisher does not automatically split or truncate your document.');
 if(message==='Photograph exceeds the safe decoding limit.'||message==='Photograph could not be sanitized.'||message==='Photograph could not be prepared.')return restore('Photo preparation could not complete. Preserve the authoring master; a restored or smaller authoring image needs deliberate review in a new snapshot.');
 return {kind:'general',help:'No reliable direct correction was identified. Keep this window and your complete editable backup. Review the message before making a deliberate change; no automatic repair or validation bypass is offered.'};
}
const titles={publisher:'Correct in Publisher',creator:'Creator review needed',recovery:'Backup or smaller-publication recovery',general:'Review before continuing'};
function appendGuide(message,container){
 const guide=recoveryFor(message),box=document.createElement('div');box.className='publisher-recovery';
 const label=document.createElement('strong');label.textContent=titles[guide.kind];box.append(label);
 const text=document.createElement('p');text.textContent=guide.help;box.append(text);
 if(guide.target&&document.getElementById(guide.target)){
  const link=document.createElement('a');link.textContent='Go to '+({filename:'PDF filename',paper:'Paper size',confirmed:'Publication confirmation',cover:'Cover photograph',publicationPhotos:'Photographs for this publication'}[guide.target]);link.href=location.href;
  // Publisher's fragment binds the selected snapshot; never replace it with a field ID.
  link.onclick=event=>{event.preventDefault();const target=document.getElementById(guide.target);if(!target)return;if(!target.matches('input,select,textarea,button'))target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'center'});};box.append(link);
 }else if(guide.href){
  const link=document.createElement('a');link.textContent=guide.kind==='recovery'?'Open editable backup tools in a new tab':'Open Pattern Creator in a new tab';link.href=guide.href;link.target='_blank';link.rel='noopener';box.append(link);
  const note=document.createElement('p');note.textContent='Keep this Publisher tab open to retain its current options. Returning here still uses the same selected frozen snapshot; choose a new snapshot explicitly after any authoring change.';box.append(note);
 }
 container.append(box);
}
export function renderPreflight(result,container){
 container.replaceChildren();
 for(const [key,title]of [['errors','Correct before exporting'],['warnings','Warnings'],['recommendations','Author review']])if(result[key].length){
  const heading=document.createElement('h3');heading.textContent=title;container.append(heading);
  for(const message of result[key]){const text=document.createElement('p');text.textContent=message;text.className=key==='errors'?'error':key==='warnings'?'warning':'';container.append(text);if(key==='errors')appendGuide(message,container);}
 }
}
export function renderFailure(message,container){container.replaceChildren();appendGuide(message,container);}
