import {review,digest,jsonBytes} from './model.mjs';
import {garmentWarnings} from './garment-review.mjs';

// The existing Graph content checks, shared with Publisher without changing eligibility.
// This inspects a draft; it does not create or save a frozen snapshot.
export async function graphContentChecks(d){
 const errors=[],warnings=[];
 const add=(message,target,location)=>errors.push({message,target,location});
 if(d.meta.designer.length>120)add('Shorten the designer name to 120 characters for the publication header and footer.','creator-meta-designer','Project & Materials → Designer name / brand');
 if(!d.meta.designer.trim())add('Add the designer name to a new reviewed snapshot.','creator-meta-designer','Project & Materials → Designer name / brand');
 if(!d.meta.description.trim())add('Add a pattern description to a new reviewed snapshot.','creator-meta-description','Project & Materials → Description');
 if(!d.pieces.some(p=>p.sections.some(sec=>sec.steps.length)))add('Add written instructions and freeze a new reviewed snapshot.','instructions','Instructions / Pieces & Sections');
 const c=d.chart;
 if(c){
  if(await digest(jsonBytes({data:c.data,yarn:c.yarn}))!==c.fingerprint)add('The reviewed chart fingerprint does not match its content.','photos','Photos & Charts → Reviewed chart reference');
  if(!['ltr','rtl'].includes(c.data.workDirection?.first)||typeof c.data.workDirection?.alternate!=='boolean')add('Review chart row directions and freeze a new snapshot.','photos','Photos & Charts → Reviewed chart reference');
  if(c.data.palette.some(p=>!p.symbol.trim()||p.symbol.length>2))add('Use one or two readable characters for each chart symbol before freezing.','photos','Photos & Charts → Reviewed chart reference');
  if(new Set(c.data.palette.map(p=>p.symbol)).size!==c.data.palette.length)add('Give each chart color a distinct symbol before freezing.','photos','Photos & Charts → Reviewed chart reference');
 }
 if(d.chart?.data.rows*d.chart?.data.cols>15000)warnings.push({message:'This large chart will be tiled across multiple numbered pages. Print at Actual size.',target:'photos',location:'Photos & Charts → Reviewed chart reference'});
 return {errors,warnings};
}

const structuralTargets={
 'Add a pattern title.':['creator-meta-title','Project & Materials → Pattern title'],
 'Graph pattern has no reviewed chart.':['photos','Photos & Charts → Reviewed chart reference'],
 'Size labels must be nonempty and distinct.':['sizeList','Project & Materials → Sizes'],
 'A section has a missing attachment.':['instructions','Instructions / Pieces & Sections → Section photos / chart'],
 'An instruction has a missing attachment.':['instructions','Instructions / Pieces & Sections → Step attachments'],
 'Repeat range must reference ordered steps in the same section.':['instructions','Instructions / Pieces & Sections → Repeat from / Repeat through'],
 'A repeat contains a circular reference.':['instructions','Instructions / Pieces & Sections → Repeat from / Repeat through']
};
function structuralIssue(message){
 const [target,location]=structuralTargets[message]||
  (message.startsWith('An instruction has no text (')?['instructions','Instructions / Pieces & Sections → Instruction text']:
   message.startsWith('Missing image: ')?['imageList','Photos & Charts → Authoring images']:[null,'Review the draft fields and retain a complete editable backup.']);
 return {message,target,location};
}
export async function assessReadiness(d,available){
 let structural;
 try{structural=review(d,available);}catch(e){return {graph:d?.type==='graph',errors:[{message:e.message,target:null,location:'Draft validation failed. Review the draft structure; keep a complete editable backup.'}],warnings:[],recommendations:[]};}
 const graph=d.type==='graph',garment=d.type==='garment',content=graph||garment?await graphContentChecks(d):{errors:[],warnings:[]};
 if(garment)content.warnings.push(...garmentWarnings(d).map(message=>({message,target:'sizeList',location:'Project & Materials → Sizes and authored instructions'})));
 const recommendations=structural.suggestions.map(message=>{
  const field=['materials','gauge','dimensions','technique'].find(k=>message.startsWith('Review missing '+k+';'));
  return {message,target:field?'creator-meta-'+field:message==='No written construction instructions yet.'?'instructions':null,location:field?'Project & Materials → '+({materials:'Other materials and equipment',gauge:'Gauge',dimensions:'Finished dimensions and units',technique:'Technique and turning/construction guidance'}[field]):'Instructions / Pieces & Sections'};
 });
 return {graph,garment,errors:[...structural.errors.map(structuralIssue),...content.errors],warnings:content.warnings,recommendations};
}

export function renderReadiness(result,container){
 const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
 container.replaceChildren(el('h3',result.graph?'Graph / Colorwork publication readiness':result.garment?'Garment / Wearable publication readiness':'Draft structure review'));
 const status=el('p',result.errors.length?result.errors.length+' blocking issue'+(result.errors.length===1?'':'s')+' found. Correct these in the draft before freezing the version you want to publish.':result.graph||result.garment?'No draft-content blockers found by this check. Author review and Publisher preflight are still required.':'No structural blockers found by this check.');
 status.className='readiness-summary';container.append(status);
 for(const [key,title]of [['errors','Blocking issues'],['warnings','Warnings — do not block publication'],['recommendations','Author recommendations — do not block publication']]){
  container.append(el('h4',title));
  if(!result[key].length){container.append(el('p','None identified by this check.'));continue;}
  const list=document.createElement('ul');
  for(const issue of result[key]){
   const item=document.createElement('li');item.append(el('p',issue.message));
   if(issue.target&&document.getElementById(issue.target)){
    const link=el('a','Go to '+issue.location);link.href='#'+issue.target;
    link.onclick=()=>{const target=document.getElementById(issue.target);if(!target)return;if(!target.matches('input,select,textarea,button,a'))target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'center'});};
    item.append(link);
   }else item.append(el('p',issue.location));
   list.append(item);
  }
  container.append(list);
 }
 if(result.graph)container.append(el('p','Chart directions or symbols are edited in the original Studio chart. Return here to review and deliberately refresh the linked chart, then check the draft again. Refresh does not rewrite authored instructions or existing snapshots.'));
 container.append(el('p',result.graph||result.garment?'This checks the editable draft, not an existing frozen snapshot. Publisher remains authoritative for the selected frozen snapshot, filename, paper, font coverage, photo selection/integrity and print quality, author confirmation, PDF limits and generated preview. Later preflight may find additional issues.':'PDF Publisher supports Graph / Colorwork and Garment / Wearable snapshots. Amigurumi publication remains unsupported.'));
 container.append(el('p','Review and test crochet the pattern. These checks do not certify crochet feasibility, fit, copyright clearance or readiness for sale.'));
}
