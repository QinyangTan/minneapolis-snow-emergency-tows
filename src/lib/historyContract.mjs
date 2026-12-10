/** Contract for historical aggregate counts; unavailable events never masquerade as zeros. */
export function validateHistory(data,story=null,geography=null){
 const require=(ok,message)=>{if(!ok)throw Error(message);};
 const count=v=>Number.isSafeInteger(v)&&v>=0;
 const unique=xs=>new Set(xs).size===xs.length;
 require(data?.schemaVersion===1&&Array.isArray(data.events)&&data.events.length>0,'Invalid historical schema');
 require(data.minimumMappedFraction>0&&data.minimumMappedFraction<=1,'Invalid coverage policy');
 require(unique(data.events.map(e=>e.id)),'Duplicate historical events');
 for(const e of data.events){
  for(const k of ['id','name','start','winter','source'])require(typeof e[k]==='string'&&e[k].length>0,'Missing event identity');
  require(Number.isFinite(Date.parse(e.start)),'Invalid historical date');
  require(count(e.tows)&&count(e.mapped)&&count(e.unmatched)&&e.mapped+e.unmatched===e.tows,'Unreconciled event counts');
  require(Number.isFinite(e.coverage)&&Math.abs(e.coverage-e.mapped/e.tows)<1e-9,'Invalid spatial coverage');
  require(Array.isArray(e.dayTotals)&&e.dayTotals.length===3&&e.dayTotals.every(count),'Invalid day totals');
  require(Array.isArray(e.unmatchedByDay)&&e.unmatchedByDay.length===3&&e.unmatchedByDay.every(count),'Invalid unmatched counts');
  require(e.quality&&count(e.quality.invalidDay)&&e.dayTotals.reduce((a,b)=>a+b,0)+e.quality.invalidDay===e.tows,'Invalid missing-day accounting');
  require(typeof e.available==='boolean'&&Array.isArray(e.reasons),'Missing eligibility state');
  if(e.available){
   require(e.coverage>=data.minimumMappedFraction&&e.reasons.length===0&&e.quality.invalidDay===0&&e.quality.duplicateIds===0,'Ineligible event marked available');
   require(Array.isArray(e.neighborhoods)&&e.neighborhoods.length>0&&unique(e.neighborhoods.map(h=>h.name)),'Invalid neighborhood identifiers');
   for(const h of e.neighborhoods)require(typeof h.name==='string'&&h.name&&Array.isArray(h.days)&&h.days.length===3&&h.days.every(count),'Invalid neighborhood counts');
   for(let i=0;i<3;i++)require(e.neighborhoods.reduce((n,h)=>n+h.days[i],0)+e.unmatchedByDay[i]===e.dayTotals[i],'Day map does not reconcile');
   require(e.unmatchedByDay.reduce((a,b)=>a+b,0)===e.unmatched,'Unmatched total mismatch');
   if(geography){const names=geography.features.map(f=>f.properties.name);require(e.neighborhoods.length===names.length&&e.neighborhoods.every(h=>names.includes(h.name)),'Historical geography join mismatch');}
  }else require(e.neighborhoods===null&&e.reasons.length>0,'Unavailable map must be null with a reason');
  if(story){const s=story.storms.find(s=>s.id===e.id);require(s&&s.tows===e.tows&&s.start===e.start&&s.winter===e.winter,'Historical/timeline mismatch');}
 }
 if(story)require(data.events.length===story.storms.length,'Historical event coverage differs from timeline');
 return data;
}
