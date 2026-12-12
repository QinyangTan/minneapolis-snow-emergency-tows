import {validateHistory} from './historyContract.mjs';
export const MAIN_FILES = ['summary.json','neighborhoods.geojson','story.json','neighborhood-context.json','history.json'];
export const FP2_FILES = ['summary.json','neighborhoods.geojson','fp2-context.json'];
export const DATA_FILES = [...MAIN_FILES,'fp2-context.json','fp2-geography.json'];
export class DataLoadError extends Error {
  constructor(kind, file, detail) { super(detail); this.name='DataLoadError'; this.kind=kind; this.file=file; }
}
const fail = (file, detail) => { throw new DataLoadError('invalid',file,detail); };
const check = (ok,file,detail) => { if(!ok) fail(file,detail); };
const obj = (v,f) => check(v && typeof v==='object' && !Array.isArray(v),f,'Expected an object.');
const text = (v,f) => check(typeof v==='string' && v.trim().length>0,f,'Missing text field.');
const num = (v,f,min=0,max=Infinity) => check(typeof v==='number' && Number.isFinite(v) && v>=min && v<=max,f,'Invalid numeric value.');
const count = (v,f) => {num(v,f);check(Number.isSafeInteger(v),f,'Invalid record count.');};
const optional = (v,f,min=0,max=Infinity) => {if(v!==null)num(v,f,min,max);};
const list = (v,f) => {check(Array.isArray(v)&&v.length>0,f,'Missing or empty array.');return v;};
const sum = (rows,key) => rows.reduce((n,r)=>n+r[key],0);
const close = (a,b,f) => check(Math.abs(a-b)<0.025,f,'Totals or ratios do not reconcile.');
function unique(rows,key,f){const names=rows.map(r=>{text(String(r[key]??''),f);return r[key];});check(new Set(names).size===names.length,f,'Duplicate identifiers.');return new Set(names);}
function same(a,b,f){check(a.size===b.size && [...a].every(x=>b.has(x)),f,'Neighborhood or event identifiers do not match.');}
function days(row,f,asArray=false){count(row.total,f);const values=asArray?list(row.days,f):[1,2,3].map(day=>({day,count:row.days?.[day]}));check(values.length===3,f,'Expected three rule days.');same(new Set(values.map(r=>r.day)),new Set([1,2,3]),f);values.forEach(r=>count(r.count,f));close(sum(values,'count'),row.total,f);}
function geometry(g,f){obj(g,f);check(['Polygon','MultiPolygon'].includes(g.type),f,'Unsupported geometry.');const polys=g.type==='Polygon'?[g.coordinates]:g.coordinates;list(polys,f).forEach(poly=>list(poly,f).forEach(ring=>{check(Array.isArray(ring)&&ring.length>=4,f,'Invalid polygon ring.');ring.forEach(p=>{check(Array.isArray(p)&&p.length>=2,f,'Invalid coordinate.');num(p[0],f,-180,180);num(p[1],f,-90,90);});check(ring[0][0]===ring.at(-1)[0]&&ring[0][1]===ring.at(-1)[1],f,'Unclosed polygon ring.');}));}
export function validateFile(file,d){
 obj(d,file);
 if(file==='history.json'){try{return validateHistory(d);}catch(e){fail(file,e.message);}}
 if(['story.json','neighborhood-context.json','fp2-context.json'].includes(file))check(d.schemaVersion===1,file,'Unsupported schema version.');
 if(file==='summary.json'){
  check(d.status==='recomputed-official-arcgis',file,'Unverified summary.');text(d.generated_at_utc,file);check(Number.isFinite(Date.parse(d.generated_at_utc)),file,'Invalid snapshot date.');days(d,file,true);count(d.unassigned_neighborhood_count,file);
  const events=list(d.events,file);unique(events,'id',file);events.forEach(e=>{text(e.season,file);days(e,file,true);});close(sum(events,'total'),d.total,file);
  for(const day of d.days)close(events.reduce((n,e)=>n+e.days.find(r=>r.day===day.day).count,0),day.count,file);
  const rows=list(d.neighborhoods,file);unique(rows,'name',file);rows.forEach(r=>{days(r,file,true);count(r.event_count,file);check(r.event_count<=events.length,file,'Invalid event recurrence.');});close(sum(rows,'total')+d.unassigned_neighborhood_count,d.total,file);obj(d.sources,file);Object.values(d.sources).forEach(url=>check(typeof url==='string'&&/^https:\/\//.test(url),file,'Invalid source link.'));
 }else if(file==='neighborhoods.geojson'){
  check(d.type==='FeatureCollection',file,'Invalid feature collection.');const rows=list(d.features,file);unique(rows.map(r=>r.properties),'name',file);
  rows.forEach(r=>{check(r.type==='Feature',file,'Invalid feature.');geometry(r.geometry,file);days(r.properties,file);obj(r.properties.byEvent,file);Object.values(r.properties.byEvent).forEach(e=>days(e,file));close(Object.values(r.properties.byEvent).reduce((n,e)=>n+e.total,0),r.properties.total,file);for(const day of [1,2,3])close(Object.values(r.properties.byEvent).reduce((n,e)=>n+e.days[day],0),r.properties.days[day],file);});
 }else if(file==='story.json'){
  obj(d.totals,file);for(const key of ['stormTows','mappedSnowTows','ordinaryTows'])count(d.totals[key],file);num(d.totals.streetKm,file);num(d.totals.snowfallSpearman,file,-1,1);
  list(d.annual,file).forEach(a=>{count(a.year,file);count(a.publicStreetTows,file);count(a.snowTows,file);check(a.publicStreetTows>0&&a.snowTows<=a.publicStreetTows,file,'Invalid annual denominator.');});unique(d.annual,'year',file);
  list(d.storms,file).forEach(s=>{for(const k of ['id','name','winter'])text(s[k],file);check(typeof s.start==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s.start)&&Number.isFinite(Date.parse(s.start)),file,'Invalid event date.');for(const k of ['day1','day2','day3','tows'])count(s[k],file);num(s.snowMm,file);close(s.day1+s.day2+s.day3,s.tows,file);});unique(d.storms,'id',file);close(sum(d.storms,'tows'),d.totals.stormTows,file);
  const rows=list(d.neighborhoods,file);unique(rows,'name',file);obj(d.typeRules,file);
  rows.forEach(r=>{for(const k of ['snowTows','ordinaryTows'])count(r[k],file);for(const k of ['snowShare','ordinaryShare'])num(r[k],file,0,100);num(r.gap,file,-100,100);close(r.snowShare-r.ordinaryShare,r.gap,file);for(const k of ['streetKm','snowRouteKm','perStreetKm','population','areaKm2','density'])optional(r[k],file);for(const k of ['age1824','renters','noVehicle','poverty'])optional(r[k],file,0,100);if(r.type!=null)check(Object.hasOwn(d.typeRules,r.type),file,'Unknown neighborhood type.');});
  const audit=d.measurement;obj(audit,file);check(audit.schemaVersion===1,file,'Unsupported measurement audit.');for(const k of ['sourceKm','allocatedKm','outsideKm'])num(audit[k],file);close(audit.allocatedKm+audit.outsideKm,audit.sourceKm,file);close(sum(rows,'streetKm'),audit.allocatedKm,file);close(audit.allocatedKm,d.totals.streetKm,file);same(unique(audit.neighborhoods,'name',file),new Set(rows.map(r=>r.name)),file);audit.neighborhoods.forEach(a=>{const h=rows.find(r=>r.name===a.name);close(a.newKm,h.streetKm,file);close(a.newRate,h.perStreetKm,file);});
  rows.forEach(h=>{obj(h.acs,file);for(const key of ['renters','noVehicle','poverty','age1824']){const a=h.acs[key];if(a===null){check(h[key]===null,file,'Missing ACS mismatch.');continue;}obj(a,file);num(a.numerator,file);num(a.denominator,file,Number.MIN_VALUE);num(a.value,file,0,100);close(a.value,100*a.numerator/a.denominator,file);close(a.value,h[key],file);optional(a.percentMoe,file);text(a.period,file);text(a.reliability,file);}});
  const robust=d.robustness;obj(robust,file);check(robust.schemaVersion===1,file,'Unsupported robustness audit.');close(robust.baselineMapped,d.totals.mappedSnowTows,file);text(robust.uncertaintyNote,file);
  const indicatorKeys=new Set(['noVehicle','renters','poverty','age1824']);same(unique(list(robust.indicators,file),'key',file),indicatorKeys,file);
  robust.indicators.forEach(r=>{for(const key of ['rho','reliableRho','omitMin','omitMax'])optional(r[key],file,-1,1);for(const key of ['n','reliableN','excludedN'])count(r[key],file);close(r.reliableN+r.excludedN,r.n,file);check(r.omitMin<=r.omitMax,file,'Invalid sensitivity range.');});
  unique(list(robust.omitEvents,file),'id',file);robust.omitEvents.forEach(e=>{text(e.label,file);count(e.removedMapped,file);count(e.remainingMapped,file);close(e.removedMapped+e.remainingMapped,robust.baselineMapped,file);count(e.top10Overlap,file);check(e.top10Overlap<=10,file,'Invalid ranking overlap.');for(const key of indicatorKeys){obj(e.associations[key],file);optional(e.associations[key].rho,file,-1,1);count(e.associations[key].n,file);}});
  unique(list(robust.thresholds,file),'id',file);robust.thresholds.forEach(s=>{text(s.label,file);check(Array.isArray(s.changed),file,'Missing changed names.');s.changed.forEach(name=>check(rows.some(h=>h.name===name),file,'Unknown scenario neighborhood.'));list(s.groups,file).forEach(g=>{text(g.type,file);count(g.neighborhoods,file);num(g.snowShare,file,0,100);num(g.streetShare,file,0,100);optional(g.perStreetKm,file);});for(const key of ['snowShare','streetShare'])close(sum(s.groups,key),100,file);});
  same(unique(list(robust.classificationUncertainty,file),'name',file),new Set(rows.map(r=>r.name)),file);robust.classificationUncertainty.forEach(r=>{if(r.possibleTypes!==null)list(r.possibleTypes,file).forEach(t=>check(Object.hasOwn(d.typeRules,t),file,'Invalid uncertainty type.'));});
  close(sum(rows,'snowTows'),d.totals.mappedSnowTows,file);close(sum(rows,'ordinaryTows'),d.totals.ordinaryTows,file);check(d.totals.mappedSnowTows>0&&d.totals.ordinaryTows>0,file,'Empty comparison denominator.');rows.forEach(r=>{close(100*r.snowTows/d.totals.mappedSnowTows,r.snowShare,file);close(100*r.ordinaryTows/d.totals.ordinaryTows,r.ordinaryShare,file);if(r.streetKm>0)close(r.snowTows/r.streetKm,r.perStreetKm,file);});
  obj(d.hours,file);const hours=list(d.hours.storms,file);hours.forEach(name=>{text(name,file);check(hours.filter(n=>n===name).length<=d.storms.filter(s=>s.name===name).length,file,'Unknown or duplicated timed event label.');});count(d.hours.tows,file);let timed=0;for(const day of [1,2,3]){const values=list(d.hours.byDay?.[day],file);check(values.length===24,file,'Expected 24 hourly counts.');values.forEach(v=>count(v,file));timed+=values.reduce((a,b)=>a+b,0);}close(timed,d.hours.tows,file);
  list(d.associations,file).forEach(a=>{text(a.key,file);text(a.label,file);for(const k of ['rho','low','high'])num(a[k],file,-1,1);check(a.low<=a.high,file,'Invalid interval.');count(a.n,file);});unique(d.associations,'key',file);
  for(const key of ['povertyGroups','neighborhoodTypes']){const groups=list(d[key],file);unique(groups,key==='povertyGroups'?'group':'type',file);groups.forEach(g=>{count(g.neighborhoods,file);for(const k of ['streetShare','snowShare','ordinaryShare','populationShare','renters','noVehicle','poverty','age1824']){if(k!=='poverty'||key==='neighborhoodTypes')num(g[k],file,0,100);}num(g.perStreetKm,file);if(key==='povertyGroups'){num(g.povertyMin,file,0,100);num(g.povertyMax,file,g.povertyMin,100);}else{check(Object.hasOwn(d.typeRules,g.type),file,'Unknown group type.');list(g.examples,file).forEach(name=>check(rows.some(r=>r.name===name),file,'Unknown example neighborhood.'));}});for(const k of ['streetShare','snowShare','ordinaryShare']){
    const omitted=key==='povertyGroups'?rows.filter(h=>h.povertyGroup==null):[];
    const missing=k==='streetShare'?100*sum(omitted,'streetKm')/d.totals.streetKm:sum(omitted,k);
    close(sum(groups,k)+missing,100,file);
   }}
 }else if(file==='neighborhood-context.json'){
  const rows=list(d.neighborhoods,file);unique(rows,'name',file);rows.forEach(r=>{num(r.areaKm2,file);num(r.streetKm,file);if(r.population!==null){obj(r.population,file);num(r.population.estimate,file);optional(r.population.moe,file);text(r.population.period,file);}obj(r.attributes,file);for(const key of ['renters','poverty','noVehicle']){const a=r.attributes[key];if(a!==null){obj(a,file);optional(a.percent,file,0,100);optional(a.moe,file);text(a.period,file);text(a.reliability,file);}}});
 }else if(file==='fp2-context.json'){
  const rows=list(d.rows,file);unique(rows,'name',file);rows.forEach(r=>{count(r.eligibleSales,file);if(r.population!==null){obj(r.population,file);num(r.population.estimate,file);text(r.population.period,file);}obj(r.metrics,file);for(const k of ['poverty','renters','noVehicle','lowIncome','salePrice','traffic']){const a=r.metrics[k];if(a!==null){obj(a,file);num(a.value,file,0,['salePrice','traffic'].includes(k)?Infinity:100);optional(a.percentMoe,file);text(a.period,file);text(a.reliability,file);text(a.table,file);}}});
 }else if(file==='fp2-geography.json'){
  check(d.tracts?.type==='FeatureCollection',file,'Missing census tracts.');list(d.tracts.features,file).forEach(r=>{geometry(r.geometry,file);text(r.properties?.name,file);text(r.properties?.geoid,file);optional(r.properties.income,file);optional(r.properties.moe,file);});unique(d.tracts.features.map(r=>r.properties),'geoid',file);
  list(d.sites,file).forEach(r=>{count(r.id,file);if(r.name!==null)text(r.name,file);text(r.neighborhood,file);num(r.aadt,file);check(Array.isArray(r.coordinates)&&r.coordinates.length===2,file,'Invalid site coordinates.');num(r.coordinates[0],file,-180,180);num(r.coordinates[1],file,-90,90);});unique(d.sites,'id',file);
 }else fail(file,'Unknown data resource.');
 return d;
}
export function validateBundle(data){
 for(const [file,d] of Object.entries(data))validateFile(file,d);
 const g=data['neighborhoods.geojson'],s=data['summary.json'],story=data['story.json'],context=data['neighborhood-context.json'];
 if(data['history.json']){try{validateHistory(data['history.json'],story,g);}catch(e){fail('history.json',e.message);}}
 if(!g)return;
 const names=new Set(g.features.map(r=>r.properties.name));
 if(s){same(names,new Set(s.neighborhoods.map(r=>r.name)),'summary.json');const events=new Set(s.events.map(r=>r.id));g.features.forEach(({properties:p})=>{same(events,new Set(Object.keys(p.byEvent)),'neighborhoods.geojson');const r=s.neighborhoods.find(r=>r.name===p.name);close(p.total,r.total,'summary.json');for(const day of [1,2,3])close(p.days[day],r.days.find(r=>r.day===day).count,'summary.json');close(r.event_count,Object.values(p.byEvent).filter(e=>e.total>0).length,'summary.json');});for(const e of s.events){const mapped=g.features.reduce((n,r)=>n+r.properties.byEvent[e.id].total,0);check(mapped<=e.total,'summary.json','Mapped event count exceeds city total.');for(const day of e.days)check(g.features.reduce((n,r)=>n+r.properties.byEvent[e.id].days[day.day],0)<=day.count,'summary.json','Mapped day count exceeds city total.');}}
 if(story){same(names,new Set(story.neighborhoods.map(r=>r.name)),'story.json');story.neighborhoods.forEach(r=>close(r.snowTows,g.features.find(a=>a.properties.name===r.name).properties.total,'story.json'));}
 if(story&&s){same(new Set(story.robustness.omitEvents.map(e=>e.id)),new Set(s.events.map(e=>e.id)),'story.json');story.robustness.omitEvents.forEach(e=>close(e.removedMapped,g.features.reduce((n,r)=>n+r.properties.byEvent[e.id].total,0),'story.json'));}
 if(context){same(names,new Set(context.neighborhoods.map(r=>r.name)),'neighborhood-context.json');if(story)story.neighborhoods.forEach(r=>{const c=context.neighborhoods.find(c=>c.name===r.name);close(r.streetKm,c.streetKm,'neighborhood-context.json');if(r.population!=null&&c.population)close(r.population,c.population.estimate,'neighborhood-context.json');});}
 if(data['fp2-context.json'])same(names,new Set(data['fp2-context.json'].rows.map(r=>r.name)),'fp2-context.json');
 if(data['fp2-geography.json'])data['fp2-geography.json'].sites.forEach(r=>check(names.has(r.neighborhood),'fp2-geography.json','Unknown site neighborhood.'));
}
