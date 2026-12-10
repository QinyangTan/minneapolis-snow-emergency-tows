export function eventRows(event,day=0,metric='count'){
 if(!event?.available)return [];
 const denominator=day?event.dayTotals[day-1]-event.unmatchedByDay[day-1]:event.mapped;
 return event.neighborhoods.map(h=>{const count=day?h.days[day-1]:h.days.reduce((a,b)=>a+b,0);return {name:h.name,count,value:metric==='share'?(denominator>0?100*count/denominator:null):count};}).sort((a,b)=>(b.value??-1)-(a.value??-1)||a.name.localeCompare(b.name));
}
export function historyDomain(events,day,metric){return Math.max(1,...events.flatMap(e=>eventRows(e,day,metric).map(r=>r.value??0)));}
export function nextPlayable(events,index){return events.findIndex((e,i)=>i>index&&e.available);}
