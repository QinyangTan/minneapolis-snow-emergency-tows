<script lang="ts">
 import {onMount} from 'svelte';
 import HistoryMap from './HistoryMap.svelte';
 import {eventRows,historyDomain,nextPlayable} from './historyModel.mjs';
 export let history:any;export let geography:any;export let eventId='';export let selected='';export let onselect:(name:string)=>void=()=>{};
 let winter='all',day=0,metric='count',compare=false,comparisonId='';let playing=false,reduced=false;
 let timer:ReturnType<typeof setInterval>|null=null;
 $: events=history.events;
 $: winters=[...new Set(events.map((e:any)=>e.winter))] as string[];
 $: filtered=events.filter((e:any)=>winter==='all'||e.winter===winter);
 function syncEvent(id:string){if(id&&winter!=='all'&&events.find((e:any)=>e.id===id)?.winter!==winter)winter='all';}
 $: syncEvent(eventId);
 $: current=events.find((e:any)=>e.id===eventId)??events[0];
 $: alternatives=events.filter((e:any)=>e.id!==current.id);
 $: if(!alternatives.some((e:any)=>e.id===comparisonId))comparisonId=alternatives.at(-1)?.id??'';
 $: if(!alternatives.length)compare=false;
 function eventLabel(event:any){return event.name+' · '+event.start;}
 $: other=events.find((e:any)=>e.id===comparisonId);
 $: index=filtered.findIndex((e:any)=>e.id===current.id);
 $: rows=eventRows(current,day,metric);
 $: otherRows=eventRows(other,day,metric);
 $: values=Object.fromEntries(rows.map((r:any)=>[r.name,r.value]));
 $: otherValues=Object.fromEntries(otherRows.map((r:any)=>[r.name,r.value]));
 $: maximum=historyDomain(events,day,metric);
 $: selectedRow=rows.find((r:any)=>r.name===selected);
 $: selectedOther=otherRows.find((r:any)=>r.name===selected);
 const fmt=(v:number|null|undefined)=>v==null?'Unavailable':v.toLocaleString('en-US',{maximumFractionDigits:2});
 function stop(){if(timer)clearInterval(timer);timer=null;playing=false;}
 export function pause(){stop();}
 function changeWinter(){stop();eventId=events.find((e:any)=>winter==='all'||e.winter===winter)?.id??'';}
 function move(delta:number){stop();eventId=filtered[Math.max(0,Math.min(filtered.length-1,index+delta))].id;}
 function play(){if(playing){stop();return;}if(reduced)return;playing=true;timer=setInterval(()=>{const next=nextPlayable(filtered,index);if(next<0){stop();return;}eventId=filtered[next].id;},1800);}
 onMount(()=>{const q=matchMedia('(prefers-reduced-motion: reduce)');const motion=()=>{reduced=q.matches;if(reduced)stop();};const visibility=()=>{if(document.hidden)stop();};motion();q.addEventListener('change',motion);document.addEventListener('visibilitychange',visibility);return()=>{stop();q.removeEventListener('change',motion);document.removeEventListener('visibilitychange',visibility);};});
</script>
<section class="history-explorer" aria-labelledby="history-title">
 <p class="eyebrow">HISTORICAL MAP EXPLORER</p><h2 id="history-title">Follow the pattern through time.</h2>
 <p>Explore {events.length} selected historical storms: {events.filter((e:any)=>e.available).length} pass the spatial coverage checks. This explorer is separate from the fixed nine-event dashboard and its ACS comparisons.</p>
 <div class="controls"><label>Winter<select bind:value={winter} on:change={changeWinter}><option value="all">All available winters</option>{#each winters as w}<option value={w}>{w}</option>{/each}</select></label><label>Historical event<select bind:value={eventId} on:change={stop}>{#each filtered as e}<option value={e.id}>{e.name} · {e.start}{e.available?'':' · map unavailable'}</option>{/each}</select></label><label>Rule day<select bind:value={day} on:change={stop}><option value={0}>All three days</option>{#each [1,2,3] as d}<option value={d}>Day {d}</option>{/each}</select></label><label>Map measure<select bind:value={metric} on:change={stop}><option value="count">Recorded tows</option><option value="share">Share of mapped records (%)</option></select></label></div>
 <div class="playback"><button on:click={()=>move(-1)} disabled={index<=0}>Previous event</button><button on:click={play} disabled={reduced||nextPlayable(filtered,index)<0&&!playing}>{playing?'Pause playback':'Play events'}</button><button on:click={()=>move(1)} disabled={index>=filtered.length-1}>Next event</button><span>{playing?'Playing mapped events only.':reduced?'Reduced motion: use Previous / Next.':'Playback skips unavailable maps and stops at the end.'}</span></div>
 <label class="compare-toggle"><input type="checkbox" bind:checked={compare} disabled={!alternatives.length} on:change={stop}/> Compare two historical events</label>
 {#if !alternatives.length}<p>Another event is needed to compare maps.</p>{/if}
 {#if compare}<label>Comparison event<select bind:value={comparisonId} on:change={stop}>{#each alternatives as e}<option value={e.id}>{e.name} · {e.start}{e.available?'':' · map unavailable'}</option>{/each}</select></label><p>Each event has its own mapped-count denominator. Use shares to compare spatial composition when event sizes differ. This comparison does not establish a time trend or individual risk.</p>{/if}
 <div class="shared-scale"><strong>Shared linear color scale · {metric==='count'?'records':'% of mapped records'} · {day?`Day ${day}`:'all days'}</strong><div class="ramp"></div><div class="scale-ticks"><span>0</span><span>{fmt(maximum/2)}</span><span>{fmt(maximum)}</span></div><small>The domain covers every eligible historical event for this rule day and measure; selecting a winter or playing events does not rescale it.</small></div>
 <div class="maps" class:comparing={compare}>
 {#each compare?[current,other]:[current] as event,i}
 <article class="event-map"><h3>{i===0?'Selected':'Comparison'}: {event.name} · {event.start}</h3><p class="event-quality">{event.tows.toLocaleString()} city records · {event.mapped.toLocaleString()} mapped · {event.unmatched.toLocaleString()} unmatched ({fmt(100*event.coverage)}% matched, all days).</p><p>Day 1: {event.dayTotals[0]} · Day 2: {event.dayTotals[1]} · Day 3: {event.dayTotals[2]}</p>
 {#if event.available}<HistoryMap {geography} values={i===0?values:otherValues} {maximum} {selected} {onselect} label={`${event.name} ${event.start} historical neighborhood map`}/>{:else}<div class="unavailable" role="status"><strong>Map unavailable</strong><p>{event.reasons.join('. ')}.</p><p>This event remains in the timeline and city totals. Missing spatial evidence is not displayed as zero neighborhood counts.</p></div>{/if}
 {#if event.unmatched>0}<details><summary>Why some locations are not mapped</summary><ul>{#each Object.entries(event.quality).filter(([key,value])=>Number(value)>0) as [key,value]}<li>{key}: {value}</li>{/each}</ul></details>{/if}</article>
 {/each}
 </div>
 <label>Inspect a neighborhood<select value={selected} on:change={e=>onselect(e.currentTarget.value)}><option value="">Choose a neighborhood</option>{#each geography.features as f}<option value={f.properties.name}>{f.properties.name}</option>{/each}</select></label>
 {#if selected}<p class="selected-history" aria-live="polite"><strong>{selected}</strong> · {eventLabel(current)}: {fmt(selectedRow?.value)} {metric==='share'?'%':'records'}{#if compare} · {eventLabel(other)}: {fmt(selectedOther?.value)} {metric==='share'?'%':'records'}{/if}</p>{/if}
 <details><summary>Read neighborhood rankings and exact values</summary><p>Ranks use the selected measure. Ties are ordered by neighborhood name.</p>
 <!-- svelte-ignore a11y_no_noninteractive_tabindex (Wide comparison tables need keyboard scrolling.) -->
 <div class="table-scroll" tabindex="0" role="group" aria-label="Historical neighborhood values"><table><thead><tr><th>Neighborhood</th><th>{eventLabel(current)} records</th><th>{metric==='share'?'Mapped share (%)':'Selected value'}</th>{#if compare}<th>{eventLabel(other)} value</th>{/if}</tr></thead><tbody>{#each rows as row}<tr><th><button on:click={()=>onselect(row.name)}>{row.name}</button></th><td>{row.count}</td><td>{fmt(row.value)}</td>{#if compare}<td>{fmt(otherValues[row.name])}</td>{/if}</tr>{/each}</tbody></table>{#if !current.available}<p>Neighborhood rankings unavailable for this event.</p>{/if}</div></details>
 <details><summary>Coverage policy and historical limitations</summary><p>{history.method}</p><p>Mapping requires valid record identifiers, complete published three-day counts and at least {history.minimumMappedFraction*100}% matched locations. This is an explicit coverage threshold, not an estimate of location accuracy. The selected archive is not a complete calendar of emergencies. Current neighborhood boundaries are used for all years.</p></details>
</section>
<style>
 .history-explorer{max-width:1180px;margin:48px auto;padding:28px;background:#f4f8fb;border:1px solid #d4e1e9;border-radius:12px;color:#173449;line-height:1.6}.eyebrow{font-size:12px;letter-spacing:.14em;font-weight:700}h2{font-size:clamp(28px,4vw,42px);line-height:1.2}h3{font-size:19px;margin:12px 0}.controls{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}label{display:block;font-weight:600;margin:12px 0}select{display:block;width:100%;min-width:0;min-height:44px;padding:8px;font-size:16px;color:inherit}.playback{display:flex;gap:10px;flex-wrap:wrap;align-items:center}.playback span,small{font-size:13px}.compare-toggle{display:flex;align-items:center;gap:10px;min-height:44px}.compare-toggle input{width:20px;height:20px}.shared-scale{max-width:600px;margin:20px 0}.ramp{height:14px;background:linear-gradient(90deg,rgb(231,241,247),rgb(21,84,128));border:1px solid #6f8796}.scale-ticks{display:flex;justify-content:space-between}.maps{display:grid;grid-template-columns:minmax(0,1fr)}.maps.comparing{grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}.event-map{min-width:0}.event-quality{font-size:14px}.unavailable{padding:28px;background:#f8ece1;border:1px solid #b98763;min-height:170px}button{min-height:44px;padding:8px 12px;font:inherit;cursor:pointer;color:inherit;border:1px solid #9bb2c3;border-radius:5px;background:white}button:disabled{opacity:.5;cursor:default}button:focus-visible,select:focus-visible,summary:focus-visible,.table-scroll:focus-visible{outline:3px solid #a8343e}details{border-top:1px solid #c8d6df;margin-top:16px;padding-top:12px}summary{min-height:44px;font-weight:700;cursor:pointer}.table-scroll{overflow:auto;max-height:420px}table{border-collapse:collapse;width:100%;font-size:15px}th,td{text-align:left;padding:8px;border-bottom:1px solid #c8d6df}th button{white-space:normal;text-align:left}.selected-history{background:white;padding:16px;border-left:4px solid #2f7db8}@media(max-width:750px){.history-explorer{margin:24px 12px;padding:16px}.controls{grid-template-columns:1fr 1fr}.maps.comparing{grid-template-columns:1fr}}@media(max-width:390px){.controls{grid-template-columns:1fr}}
</style>
