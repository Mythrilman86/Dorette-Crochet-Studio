const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const approvedReleaseWording={"assets/written-pattern.mjs": [["Written Pattern Companion supports up to 300 PDF pages.", "This prototype supports up to 300 PDF pages."], ["Written Pattern Companion supports up to 300 instruction markers.", "This prototype supports up to 300 instruction markers."]], "assets/creator/ui.mjs": [["Open PDF Publisher (Beta)", "Prepare professional PDF"]], "assets/publisher/ui.mjs": [["PDF Publisher (Beta) enforces an 18 MB margin", "this prototype enforces an 18 MB margin"]], "pattern-creator.html": [["Pattern Creator (Beta) | Dee’s Crochet Studio", "Pattern Creator & Publisher — Private Stage B"], ["<h1>Pattern Creator (Beta)</h1>", "<h1>Pattern Creator & Publisher</h1>"], [">Pattern Creator (Beta)</a>", ">Pattern Creator</a>"], ["Beta: This feature is available to use and is still being improved. Back up important projects regularly. PDF Publisher (Beta) supports Graph / Colorwork PDFs from reviewed frozen snapshots. Drafts and photos stay on this device.", "Private authoring preview. Prepare a professional Graph / Colorwork PDF from a reviewed frozen snapshot. Drafts and photos stay on this device."]], "experience.js": [["      paragraph(news.content, '2.7.1 — Recycle Bin action labels wrap in narrow panels, including enlarged text and bulk selection. Includes the feature set prepared for the unpublished 2.7.0 candidate.');\n", ""], ["      paragraph(\n        news.content,\n        '2.7.0 — New 80 × 110 project preset, movable Crop to Fill, framed-photo/stitch previews, improved grayscale and optional Cartoon preparation, row tracking, Pattern Creator (Beta) and PDF Publisher (Beta).'\n      );\n      const releaseLink = document.createElement('a'); releaseLink.href='./release-notes.html'; releaseLink.textContent='Read v2.7.1 release notes and installation guidance'; news.content.append(releaseLink);\n", ""]]};
const accepted={
  "assets/creator/ui.mjs": "99fd89264b1e90268ca65b1c841d2b248fc376db99eba58d7c8f1acfc5c2e45e",
  "assets/creator/backup.mjs": "fb59a3a07ac66721347c2813e5b1a84dd8949e6e217f52959887ac77d8d12732",
  "assets/creator/model.mjs": "50eb0e9b8967ca275ec47905e747fdfa551331ca1f82ddf5b8cda2bb8701be6b",
  "assets/creator/store.mjs": "007623ada81029d670dcdb5793c90c1ed412e8a434f5179dc46b9bb8fac435c2",
  "pattern-creator.html": "28e46e6773552d3160b68aa3f3f65b7086cee20776c26384e1bc23749fcc03ee",
  "assets/written-backup.mjs": "cff1e04e580ec2aa9a332fc7807c7494f6df298dfdfd12a91b4924d806d5eda6",
  "assets/written-pattern.mjs": "24904103e886236b4a6a20b6ff029b38dfb57da785173546258d2d02d1d2baf5",
  "assets/publisher/layout.mjs": "649fc7fc2dcc63d47c85577c16540fb85a18d9ce30efb45c12bf645d85ed8aee",
  "assets/publisher/images.mjs": "ace8a610eaf3b963ba76cd414b545f91ec8076ec491f7530fd7bb37478e3bf81",
  "assets/publisher/ui.mjs": "93c402d89391f88d6ee5d76f2f98a5a025dec8ba302a048a7a382079ff18b973",
  "assets/publisher/worker.js": "a3d9676fd0cee60f398d62c58800ff42b7b6dd7a991a4b6de47c394b7435690d",
  "assets/publisher/contrast.mjs": "2f380d094f5e3554dc28d5f462edb985f8edfb329dbe4b27444864db3e4cef73",
  "experience.js": "7d338d0edb92b6e99dfac0dd6b79e26a7e16e8fe140e3182b895d5aa94ae70b4"
};
// Exact Report #220 update-safety additions and Report #252 save-before-Publisher fix.
// No historical hash is changed.
// Everything outside these mandatory single-occurrence blocks remains fingerprinted.
const approvedUpdateChanges = {
  "assets/creator/ui.mjs": [
    [
      "button('Open PDF Publisher (Beta)',async()=>{await save();location.href=",
      "button('Open PDF Publisher (Beta)',()=>{location.href="
    ],
    [
      "\nwindow.StudioUpdateSafety?.register('creator',async()=>{if(busy)return false;await save();await chain;return !dirty&&!busy&&!pendingImages.size;});\n",
      ""
    ]
  ],
  "pattern-creator.html": [
    [
      "<head><script src=\"./update-safety.js\"></script>",
      "<head>"
    ]
  ],
  "assets/written-pattern.mjs": [
    [
      "\n// A retained marker is a saved selection, not necessarily an unsaved edit.\nlet pendingImportTitle=false;\n$('patternTitle').addEventListener('input',()=>{pendingImportTitle=true;});\nfunction writtenUnsaved(){\n const row=current(),selected=pattern?.instructions.find(entry=>entry.id===draft?.id);\n const changedMarker=!!draft&&(!selected||JSON.stringify(draft)!==JSON.stringify(selected));\n return pendingImportTitle||!!$('pdf').files?.length||changedMarker||\n   $('note').value!==(row?.note||'')||$('label').value!==(draft?.label||'');\n}\nwindow.StudioUpdateSafety?.register('companion',async()=>{\n if(!db||saving||operationPending||drag||writtenUnsaved())return false;\n await saveChain;return true;\n});\nwindow.addEventListener('beforeunload',event=>{\n if(saving||operationPending||writtenUnsaved()){event.preventDefault();event.returnValue='';}\n});\n",
      ""
    ],
    [
      " await openPattern(entry.id);await refreshLibrary();$('pdf').value='';pendingImportTitle=false;say('PDF imported successfully.');",
      " await openPattern(entry.id);await refreshLibrary();$('pdf').value='';say('PDF imported successfully.');"
    ]
  ],
  "assets/publisher/ui.mjs": [
    [
      "\nwindow.StudioUpdateSafety?.register('publisher',()=>false);\n",
      ""
    ]
  ]
};
// Exact Report #254 guidance changes; original historical fingerprints remain unchanged.
const approvedReadinessChanges = {
  "assets/creator/ui.mjs": [
    [
      "import {prepareImage} from './optimize.mjs';\nimport {assessReadiness,renderReadiness} from './publication-readiness.mjs';",
      "import {prepareImage} from './optimize.mjs';"
    ],
    [
      "function changed(){$('reviewResults').textContent='Draft changed. Check draft & publication readiness again before relying on earlier guidance.';generation++;",
      "function changed(){generation++;"
    ],
    [
      "function render(){if(!draft)return;$('reviewResults').textContent='Check this editable draft before freezing the version you want to publish.';",
      "function render(){if(!draft)return;"
    ],
    [
      "$('metadata').replaceChildren(...META.map(k=>{const field=k==='terminology'?select(labels[k],draft.meta[k],[['US','US'],['UK','UK']],v=>{draft.meta[k]=v;changed();}):input(labels[k],draft.meta[k],v=>{draft.meta[k]=v;changed();},!['title','designer','difficulty','hooks'].includes(k));field.querySelector('input,select,textarea').id='creator-meta-'+k;return field;}))",
      "$('metadata').replaceChildren(...META.map(k=>k==='terminology'?select(labels[k],draft.meta[k],[['US','US'],['UK','UK']],v=>{draft.meta[k]=v;changed();}):input(labels[k],draft.meta[k],v=>{draft.meta[k]=v;changed();},!['title','designer','difficulty','hooks'].includes(k))))"
    ],
    [
      "const b=await bundle(),result=await assessReadiness(draft,new Set(b.images.map(i=>i.descriptor.id)));renderReadiness(result,$('reviewResults')); ",
      "const b=await bundle(),result=review(draft,new Set(b.images.map(i=>i.descriptor.id)));$('reviewResults').replaceChildren(el('h3','Errors'),...result.errors.map(t=>el('p',t)),el('h3','Suggestions / author review'),...result.suggestions.map(t=>el('p',t)),el('p',result.notice));"
    ]
  ],
  "pattern-creator.html": [
    [
      "Check draft &amp; publication readiness</button>",
      "Check draft structure</button>"
    ],
    [
      "<div id=\"reviewResults\" role=\"status\" aria-live=\"polite\" aria-atomic=\"true\"></div>",
      "<div id=\"reviewResults\" role=\"status\"></div>"
    ]
  ],
  "assets/publisher/layout.mjs": [
    [
      "import {chartTextContrast} from './contrast.mjs';\nimport {graphContentChecks} from '../creator/publication-readiness.mjs';",
      "import {chartTextContrast} from './contrast.mjs';"
    ],
    [
      " const content=await graphContentChecks(d);errors.push(...content.errors.map(issue=>issue.message));\n",
      " if(d.meta.designer.length>120)errors.push('Shorten the designer name to 120 characters for the publication header and footer.');if(!d.meta.designer.trim())errors.push('Add the designer name to a new reviewed snapshot.');if(!d.meta.description.trim())errors.push('Add a pattern description to a new reviewed snapshot.');\n if(!d.pieces.some(p=>p.sections.some(sec=>sec.steps.length)))errors.push('Add written instructions and freeze a new reviewed snapshot.');\n const c=d.chart;if(c){if(await digest(jsonBytes({data:c.data,yarn:c.yarn}))!==c.fingerprint)errors.push('The reviewed chart fingerprint does not match its content.');if(!['ltr','rtl'].includes(c.data.workDirection?.first)||typeof c.data.workDirection?.alternate!=='boolean')errors.push('Review chart row directions and freeze a new snapshot.');if(c.data.palette.some(p=>!p.symbol.trim()||p.symbol.length>2))errors.push('Use one or two readable characters for each chart symbol before freezing.');if(new Set(c.data.palette.map(p=>p.symbol)).size!==c.data.palette.length)errors.push('Give each chart color a distinct symbol before freezing.');}\n"
    ],
    [
      " warnings.push(...content.warnings.map(issue=>issue.message));",
      " if(d.chart?.data.rows*d.chart?.data.cols>15000)warnings.push('This large chart will be tiled across multiple numbered pages. Print at Actual size.');"
    ]
  ]
};
// Exact Report #256 presentation-only Publisher recovery additions.
const approvedPublisherRecoveryChanges = {
  "assets/publisher/ui.mjs": [
    [
      "import {sanitizePhoto} from './images.mjs';\nimport {renderPreflight,renderFailure} from './recovery.mjs';",
      "import {sanitizePhoto} from './images.mjs';"
    ],
    [
      "function messages(result){renderPreflight(result,$('preflight'));}",
      "function messages(result){$('preflight').replaceChildren();for(const [key,title]of [['errors','Correct before exporting'],['warnings','Warnings'],['recommendations','Author review']])if(result[key].length){$('preflight').append(el('h3',title));for(const message of result[key]){const p=el('p',message);p.className=key==='errors'?'error':key==='warnings'?'warning':'';$('preflight').append(p);}}}"
    ],
    [
      "function invalidate(){$('preflight').replaceChildren();$('recovery').replaceChildren();$('exportStatus').className='';job++;",
      "function invalidate(){job++;"
    ],
    [
      "$('exportStatus').className='error';renderFailure(e.message,$('recovery'));}}finally",
      "$('exportStatus').className='error';}}finally"
    ],
    [
      "}catch(e){$('snapshotSummary').textContent=e.message;renderFailure(e.message,$('recovery'));}})();",
      "}catch(e){$('snapshotSummary').textContent=e.message;}})();"
    ]
  ]
};
// Exact Report #258 late-cancellation guards/cleanup; historical fingerprints stay unchanged.
const approvedLateCancellationChanges = {
  "assets/publisher/ui.mjs": [
    [
      "job++;previewTask?.cancel();previewTask=null;cancelGeneration?.();",
      "job++;cancelGeneration?.();"
    ],
    [
      "async function abandonPreview(task){await task.destroy();if(loadingTask===task){loadingTask=null;pdf=null;$('previousPage').disabled=$('nextPage').disabled=true;}}\nasync function renderPage(token=job){if(!pdf)return;previewTask?.cancel();const currentPdf=pdf,currentPage=page,p=await currentPdf.getPage(currentPage);if(token!==job)return;const viewport=p.getViewport({scale:1.25}),canvas=$('pdfPreview');canvas.width=viewport.width;canvas.height=viewport.height;const task=p.render({canvasContext:canvas.getContext('2d'),viewport});previewTask=task;try{await task.promise;}catch(e){if(e.name!=='RenderingCancelledException')throw e;return;}if(token!==job)return;const text=await p.getTextContent();if(token!==job)return;$('pageText').textContent=text.items.map(x=>x.str+(x.hasEOL?'\\n':' ')).join('');$('pageNumber').textContent=currentPage+' / '+currentPdf.numPages;$('previousPage').disabled=currentPage===1;$('nextPage').disabled=currentPage===currentPdf.numPages;}",
      "async function renderPage(){if(!pdf)return;previewTask?.cancel();const p=await pdf.getPage(page),viewport=p.getViewport({scale:1.25}),canvas=$('pdfPreview');canvas.width=viewport.width;canvas.height=viewport.height;previewTask=p.render({canvasContext:canvas.getContext('2d'),viewport});try{await previewTask.promise;}catch(e){if(e.name!=='RenderingCancelledException')throw e;return;}const text=await p.getTextContent();$('pageText').textContent=text.items.map(x=>x.str+(x.hasEOL?'\\n':' ')).join('');$('pageNumber').textContent=page+' / '+pdf.numPages;$('previousPage').disabled=page===1;$('nextPage').disabled=page===pdf.numPages;}"
    ],
    [
      "const check=await preflight(snapshot,records,options,coverage);if(job!==token)return;messages(check);",
      "const check=await preflight(snapshot,records,options,coverage);messages(check);"
    ],
    [
      "const next=await nextTask.promise;if(job!==token){await abandonPreview(nextTask);return;}",
      "const next=await nextTask.promise;if(job!==token){await nextTask.destroy();return;}"
    ],
    [
      "const previousTask=loadingTask;loadingTask=null;pdf=null;await previousTask?.destroy();if(job!==token){await abandonPreview(nextTask);return;}loadingTask=nextTask;",
      "await loadingTask?.destroy();loadingTask=nextTask;"
    ],
    [
      "page=1;await renderPage(token);if(job!==token){await abandonPreview(nextTask);return;}const receipt=",
      "page=1;await renderPage();const receipt="
    ],
    [
      "outputSha256:await digest(bytes)};if(job!==token){await abandonPreview(nextTask);return;}artifact={bytes,receipt};",
      "outputSha256:await digest(bytes)};artifact={bytes,receipt};"
    ]
  ]
};
const approvedGarmentChanges=require('./garment-preservation-allowances.json');
function normalizeApprovedUpdates(file, content) {
  for(const [current,previous] of approvedGarmentChanges[file]||[]){
    assert.equal(content.split(current).length-1,1,file+': Garment block must occur exactly once');
    content=content.replace(current,previous);
  }
  for (const [current, previous] of approvedLateCancellationChanges[file] || []) {
    assert.equal(content.split(current).length - 1, 1, file + ': late-cancellation block must occur exactly once');
    content = content.replace(current, previous);
  }
  for (const [current, previous] of approvedPublisherRecoveryChanges[file] || []) {
    assert.equal(content.split(current).length - 1, 1, file + ': Publisher recovery block must occur exactly once');
    content = content.replace(current, previous);
  }
  for (const [current, previous] of approvedReadinessChanges[file] || []) {
    assert.equal(content.split(current).length - 1, 1, file + ': readiness block must occur exactly once');
    content = content.replace(current, previous);
  }
  for (const [current, previous] of approvedUpdateChanges[file] || []) {
    assert.equal(content.split(current).length - 1, 1,
      file + ': approved update-safety block must occur exactly once');
    content = content.replace(current, previous);
  }
  return content;
}
test('Build27 preserves accepted restore-as-copy, backup/schema, Companion and publisher modules with approved interface changes',()=>{for(const [file,hash] of Object.entries(accepted)){let content=fs.readFileSync(path.join(__dirname,'..',file),'utf8').replaceAll('\r\n','\n');content=normalizeApprovedUpdates(file,content);for(const [current,previous] of approvedReleaseWording[file]||[])content=content.replace(current,previous);if(file==='pattern-creator.html')content=content.replace(/<h3>Authoring images<\/h3><p>[^<]*<\/p>/,"<h3>Authoring images</h3><p>PNG/JPEG only: 5 MiB and 16 megapixels per image; 50 MiB total including snapshot-retained originals. Oversized images are optimized locally. The optimized file becomes this draft’s authoring master; the Gallery original is unchanged. Unmodified imports keep their bytes. Future buyer exports must remove sensitive metadata.</p>").replace(/(<input id="photoFiles" type="file" accept=")[^"]+/,'$1image/png,image/jpeg');content=content.replace('<link rel="stylesheet" href="./control-feedback.css">\n','');assert.equal(crypto.createHash('sha256').update(content).digest('hex'),hash,file+' changed from accepted Build26');}});

test('approved update normalization rejects missing, changed and duplicated blocks', () => {
  for (const [file, edits] of Object.entries(approvedUpdateChanges)) {
    const original = fs.readFileSync(path.join(__dirname, '..', file), 'utf8').replaceAll('\r\n', '\n');
    for (const [current] of edits) {
      for (const replacement of ['', current + current, current.replace(/[^\s]/, '!')]) {
        const changed = original.replace(current, replacement);
        assert.throws(() => normalizeApprovedUpdates(file, changed), /exactly once/, file);
      }
    }
  }
});

test('normalization retains every byte outside the approved blocks', () => {
  for (const file of Object.keys(approvedUpdateChanges)) {
    const content = fs.readFileSync(path.join(__dirname, '..', file), 'utf8').replaceAll('\r\n', '\n');
    const baseline = normalizeApprovedUpdates(file, content);
    const changed = normalizeApprovedUpdates(file, content + '// unapproved unrelated change\n');
    assert.notEqual(crypto.createHash('sha256').update(changed).digest('hex'),
      crypto.createHash('sha256').update(baseline).digest('hex'), file);
  }
});

test('readiness normalization rejects missing, altered and duplicated guidance blocks', () => {
  for (const [file, edits] of Object.entries(approvedReadinessChanges)) {
    const content=fs.readFileSync(path.join(__dirname,'..',file),'utf8').replaceAll('\r\n','\n');
    for (const [current] of edits) for (const replacement of ['',current+current,current.replace(/[^\s]/,'!')]) {
      assert.throws(()=>normalizeApprovedUpdates(file,content.replace(current,replacement)),/exactly once/,file);
    }
  }
});

test('Publisher recovery normalization rejects missing, changed and duplicated presentation blocks',()=>{
  for(const [file,edits]of Object.entries(approvedPublisherRecoveryChanges)){
    const content=fs.readFileSync(path.join(__dirname,'..',file),'utf8').replaceAll('\r\n','\n');
    for(const [current]of edits)for(const replacement of ['',current+current,current.replace(/[^\s]/,'!')])assert.throws(()=>normalizeApprovedUpdates(file,content.replace(current,replacement)),/exactly once/,file);
  }
});

test('late-cancellation normalization rejects missing, altered and duplicated guard blocks',()=>{
  for(const [file,edits]of Object.entries(approvedLateCancellationChanges)){
    const content=fs.readFileSync(path.join(__dirname,'..',file),'utf8').replaceAll('\r\n','\n');
    for(const [current]of edits)for(const replacement of ['',current+current,current.replace(/[^\s]/,'!')])assert.throws(()=>normalizeApprovedUpdates(file,content.replace(current,replacement)),/exactly once/,file);
  }
});

test('Garment normalization rejects missing, altered, duplicated and unrelated changes',()=>{
 for(const [file,edits]of Object.entries(approvedGarmentChanges)){
  const content=fs.readFileSync(path.join(__dirname,'..',file),'utf8').replaceAll('\r\n','\n');
  for(const [current]of edits)for(const replacement of ['',current+current,current.replace(/[^\s]/,'!')])assert.throws(()=>normalizeApprovedUpdates(file,content.replace(current,replacement)),/exactly once/,file);
  assert.notEqual(normalizeApprovedUpdates(file,content+'// unapproved change'),normalizeApprovedUpdates(file,content));
 }
});
