<script lang="ts">
  import { displayNumber } from '../displayNumber.mjs';
  import { comparisonScales, mapLegend } from './mapScales.mjs';
  import { TYPE_ORDER, TYPE_COLORS, DAY_COLORS, HOUR_ORDER, hourlyPeak, hourLabel, fmt0, X_ATTRIBUTES, PHILLIPS, topMovers } from './storyModel.mjs';
  let {story, view, onevent=()=>{}, selected = null, onselect = () => {}, xKey = 'noVehicle', colorBy = 'type'}: {story:any;view:string;onevent?:(id:string)=>void;selected?:string|null;onselect?:(name:string)=>void;xKey?:string;colorBy?:string} = $props();
  const isMap = $derived(['map-snow','map-ordinary','map-gap','map-street','phillips','explore'].includes(view));
  const hasNeighborhood = $derived(isMap || ['glyphmap','dumbbell'].includes(view) || view.startsWith('scatter'));
  const metric = $derived(view === 'map-snow' ? 'snow' : view === 'map-ordinary' ? 'ordinary' : view === 'map-gap' ? 'gap' : 'street');
  const info = $derived({snow:{title:'Share of snow tows',key:'snowShare',unit:'%'},ordinary:{title:'Share of police-stop tows',key:'ordinaryShare',unit:'%'},gap:{title:'Snow share minus police-stop share',key:'gap',unit:' pp'},street:{title:'Snow tows per street-km',key:'perStreetKm',unit:' records/km'}}[metric]);
  const scales = $derived(comparisonScales(story.neighborhoods));
  const legend = $derived(mapLegend(metric,scales));
  const areas = $derived([...story.neighborhoods].sort((a:any,b:any)=>a.name.localeCompare(b.name)));
  const focus = $derived(story.neighborhoods.find((h:any)=>h.name===selected));
  const ranking = $derived.by(()=>{
    if(view==='phillips')return [...PHILLIPS,'South Uptown'].map(name=>story.neighborhoods.find((h:any)=>h.name===name)).filter(Boolean);
    if(view==='dumbbell')return topMovers(story.neighborhoods);
    const sorted=[...story.neighborhoods].filter((h:any)=>h[info.key]!=null).sort((a:any,b:any)=>b[info.key]-a[info.key]);
    return metric==='gap'?[...sorted.slice(0,3),...sorted.slice(-3)]:sorted.slice(0,6);
  });
  const number = (value:any,unit='') => value==null ? 'Unavailable' : `${displayNumber(value, 2, unit === '%' ? 3 : 4)}${unit}`;
</script>
<div class="mobile-data">
  {#if isMap}
    <div class="html-legend" aria-label="Map legend">
      <h4>{info.title}</h4><div class="ramp" style:background={legend.gradient}></div>
      <div class="ticks">{#each legend.ticks as value}<span>{number(value,info.unit)}</span>{/each}</div>
      <p>{metric==='gap'?'Blue: positive · orange: negative · zero: neutral.':metric==='street'?'Linear scale. Street length is not parking supply.':'Shared linear percentage scale for both maps.'}</p>
    </div>
  {/if}
  {#if view==='glyphmap' || view==='types' || (view.startsWith('scatter') && colorBy==='type')}
    <div class="html-legend" aria-label="Neighborhood type legend"><h4>Neighborhood types</h4><ul>{#each TYPE_ORDER as type}<li><i style:background={(TYPE_COLORS as Record<string,string>)[type]}></i>{type}</li>{/each}</ul></div>
  {:else if view.startsWith('scatter')}
    <div class="html-legend"><h4>Storm share gap</h4><p>Blue: gains at least 2 pp. Orange: loses at least 2 pp. Gray: within 2 pp.</p></div>
  {/if}
  {#if view.startsWith('storms') || view==='glyphmap'}
    <ul class="day-legend">{#each [1,2,3] as day}<li><i style:background={(DAY_COLORS as Record<number,string>)[day]}></i>Day {day}</li>{/each}</ul>
  {/if}
  {#if hasNeighborhood}
    <label class="area-picker">Inspect a neighborhood
      <select aria-label="Inspect a neighborhood" value={selected === 'all' ? '' : selected ?? ''} onchange={(event)=>onselect(event.currentTarget.value || 'all')}>
        <option value="">Choose a neighborhood</option>{#each areas as area}<option value={area.name}>{area.name}</option>{/each}
      </select>
    </label>
    {#if focus}
      <section class="selected-area" aria-label="Selected neighborhood values">
        <h4>{focus.name}</h4><p>{focus.type ?? 'Neighborhood'}</p>
        <dl><dt>Snow tow records</dt><dd>{number(focus.snowTows)}</dd><dt>Snow share</dt><dd>{number(focus.snowShare,'%')}</dd><dt>Police-stop tow share</dt><dd>{number(focus.ordinaryShare,'%')}</dd><dt>Share difference</dt><dd>{number(focus.gap,' pp')}</dd><dt>Snow tows / street-km</dt><dd>{number(focus.perStreetKm)}</dd>
          {#if view.startsWith('scatter')}<dt>{(X_ATTRIBUTES as Record<string,string>)[xKey]}</dt><dd>{number(focus[xKey],'%')}</dd>{/if}
        </dl>
      </section>
    {/if}
    {#if isMap || view==='dumbbell'}
      <h4>{metric==='gap'||view==='dumbbell'?'Largest share differences':view==='phillips'?'Phillips and South Uptown':'Highest values'}</h4>
      <ul class="rank-list">{#each ranking as row}<li><button type="button" aria-pressed={selected===row.name} onclick={()=>onselect(row.name)}><span>{row.name}</span><strong>{view==='dumbbell'?number(row.gap,' pp'):number(row[info.key],info.unit)}</strong></button></li>{/each}</ul>
    {/if}
  {/if}
  {#if view.startsWith('year')}
    <h4>Annual public-street tows</h4><table><thead><tr><th>Year</th><th>All tows</th><th>Snow tows</th><th>Snow share</th></tr></thead><tbody>{#each story.annual as row}<tr><th>{row.year}</th><td>{fmt0.format(row.publicStreetTows)}</td><td>{fmt0.format(row.snowTows)}</td><td>{number(100*row.snowTows/row.publicStreetTows,'%')}</td></tr>{/each}</tbody></table>
  {:else if view.startsWith('storms')}
    <details><summary>Read all {story.storms.length} storms and exact counts</summary>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard users need to scroll this bounded table.) -->
    <div class="table-scroll" tabindex="0" role="region" aria-label="Storm counts"><table><thead><tr><th>Storm / start date</th><th>Day 1</th><th>Day 2</th><th>Day 3</th><th>Total</th></tr></thead><tbody>{#each story.storms as row}<tr><th><button onclick={()=>onevent(row.id)} aria-label={`Explore ${row.name} ${row.start} on the map`}>{row.name}</button><small>{row.start}</small></th><td>{row.day1}</td><td>{row.day2}</td><td>{row.day3}</td><td>{row.tows}</td></tr>{/each}</tbody></table></div></details>
  {:else if view==='hours'}
    <p>Peak tow calls by hour</p>
    {#each [1,2,3] as day}<div><strong>Day {day}</strong> · {hourlyPeak(story.hours.byDay[day]).label}</div>{/each}
    <p>Parking rules start at 9 pm on Day 1 and 8 am on Days 2 and 3.</p>
    <details><summary>Read exact hourly counts</summary><table><thead><tr><th>Hour</th><th>Day 1</th><th>Day 2</th><th>Day 3</th></tr></thead><tbody>{#each HOUR_ORDER as hour}<tr><th>{hourLabel(hour)}</th>{#each [1,2,3] as day}<td>{story.hours.byDay[day][hour]}</td>{/each}</tr>{/each}</tbody></table></details>
  {:else if view==='types' || view==='groups'}
    <details><summary>Read exact group shares</summary><table><thead><tr><th>Group</th><th>Street share</th><th>Snow share</th><th>Police-stop share</th></tr></thead><tbody>{#each (view==='types'?story.neighborhoodTypes:story.povertyGroups) as row,i}<tr><th>{row.type ?? ['Richest fifth','Second','Middle','Fourth','Poorest fifth'][i]}</th><td>{number(row.streetShare,'%')}</td><td>{number(row.snowShare,'%')}</td><td>{number(row.ordinaryShare,'%')}</td></tr>{/each}</tbody></table></details>
  {:else if view.startsWith('scatter')}
    <p>X: {(X_ATTRIBUTES as Record<string,string>)[xKey]}. Y: snow tows per street-km (square-root scale). Dot size: residents.</p>
    <details><summary>Read correlations and uncertainty</summary><ul>{#each story.associations as row}<li>{row.label}: ρ {number(row.rho)}; 95% neighborhood-bootstrap interval {number(row.low)} to {number(row.high)}.</li>{/each}</ul></details>
  {/if}
</div>
<style>
  .mobile-data{font-size:16px;line-height:1.5;color:#173449;margin-top:16px;overflow-wrap:anywhere}h4{font-size:17px;line-height:1.4;margin:12px 0 8px}p{margin:8px 0}ul{padding:0;list-style:none}li{margin:7px 0}i{display:inline-block;width:16px;height:16px;margin-right:8px;border:1px solid #72899b;vertical-align:middle}.ramp{height:18px;border:1px solid #a5b7c6;border-radius:3px}.ticks{display:flex;justify-content:space-between;gap:8px;font-size:14px}.ticks span:last-child{text-align:right}.day-legend{display:flex;flex-wrap:wrap;gap:14px}.area-picker{display:block;font-weight:700;margin:18px 0}select{display:block;width:100%;min-width:0;min-height:44px;margin-top:8px;padding:8px;font-size:16px;color:#173449;background:white;border:1px solid #8ea8bc;border-radius:5px}.selected-area{background:#edf5fb;border:1px solid #c4d8e8;padding:12px;border-radius:6px}.selected-area h4{margin-top:0}dl{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;margin:0}dd{margin:0;text-align:right;font-weight:700}dt{min-width:0}.rank-list button{display:flex;justify-content:space-between;align-items:center;gap:12px;width:100%;min-height:44px;text-align:left;padding:10px;border:1px solid #c6d7e4;border-radius:5px;background:white;color:#173449;font:inherit}.rank-list strong{flex-shrink:0}.rank-list button[aria-pressed=true]{background:#e4eff8;border-color:#215a89}summary{cursor:pointer;padding:12px 0;min-height:44px;font-weight:700}table{border-collapse:collapse;width:100%;font-size:14px;table-layout:fixed}th,td{padding:10px 4px;border-bottom:1px solid #d1dfe9;text-align:right;overflow-wrap:anywhere}th:first-child{text-align:left}small{display:block;font-size:12px;font-weight:400}.table-scroll{max-height:420px;overflow:auto}button:focus-visible,select:focus-visible,summary:focus-visible,.table-scroll:focus-visible{outline:3px solid #a8343e;outline-offset:2px}
</style>
