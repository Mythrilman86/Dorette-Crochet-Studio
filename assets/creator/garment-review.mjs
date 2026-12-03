// Advisory only; all-common instructions do not need sparse-size warnings.
export function garmentWarnings(d){
 const warnings=[];
 if(!d.sizes.length)warnings.push('No sizes were entered. Review garment measurements and fit; no one-size designation or grading is inferred.');
 const sparse=d.pieces.flatMap(p=>p.sections.flatMap(s=>s.steps)).filter(t=>{const n=d.sizes.filter(s=>t.sizeValues[s.id]?.trim()).length;return n>0&&n<d.sizes.length;}).length;
 if(sparse)warnings.push(sparse+' instruction(s) have some but not all size-specific entries. Review omissions; missing values are not inherited or calculated.');
 return warnings;
}
