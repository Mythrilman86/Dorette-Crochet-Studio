import {syntheticPublication} from './publisher-fixture.mjs';
import {newPiece,newSection,newStep,snapshot} from '../assets/creator/model.mjs';
// Original fictional publishing QA prose, not a graded or usable crochet pattern.
export async function syntheticGarment(images=[],chart=false,long=false){
 const {draft:d}=await syntheticPublication(images);d.type='garment';
 d.meta.title='Violet Layers — Synthetic Garment QA';d.meta.description='Fictional garment document for publication testing only. Not construction instructions, a graded pattern or a product for sale.';
 d.meta.dimensions='All measurements below are fictional author-entered notes. No fit or size arithmetic is claimed.';
 d.meta.technique='Keep the authored piece order. Assembly and finishing below are synthetic review prose.';
 d.sizes=[{id:'size-c',label:'Sample C',notes:'Author note: 43 cm; illustrative only.'},{id:'size-a',label:'Sample A',notes:'Author note: 31 cm; illustrative only.'},{id:'size-b',label:'Sample B',notes:'Author note: 37 cm; illustrative only.'}];
 d.pieces=[];
 for(const [part,name]of ['Back panel','Assembly and finishing','Front panel'].entries()){
  const p=newPiece();p.name=name;const sec=newSection();sec.title=['Body construction','Join and edge review','Front construction'][part];
  for(let i=0;i<(long?36:6);i++){const t=newStep(['row','round','note'][i%3]);t.text=`GARMENT QA ${part+1}-${i+1}. `+(long?'Exact authored multi-size document-flow prose; do not infer crochet shaping, fit or missing instructions. ':'Fictional instruction for layout review. ').repeat(long?7:1);t.note=i===0?'Authored note — Café Ω Ж':'';t.count=i===1?17:null;t.sizeValues=i%3===0?{'size-b':'B-only original '+i,'size-c':'C-only original '+i,'size-a':'A-only original '+i}:{};sec.steps.push(t);}
  sec.steps[2].repeat={from:sec.steps[0].id,to:sec.steps[1].id,times:2};
  if(images.length)sec.attachments=[images[0].descriptor.id];if(images.length>1)sec.steps[0].attachments=[images[1].descriptor.id];
  if(chart&&part===0){sec.attachments.push('chart');sec.steps[1].attachments.push('chart');}
  p.sections=[sec];d.pieces.push(p);
 }
 if(!chart)d.chart=null;
 return {draft:d,snapshot:await snapshot(d)};
}
