<script lang="ts">
 import {base} from '$app/paths';
 export let story:any;
 let neighborhood='Marcy Holmes';
 let indicator='noVehicle'; let scenario='renter-55';
 $: robust=story.robustness;
 $: result=robust?.indicators.find((r:any)=>r.key===indicator);
 $: scenarioResult=robust?.thresholds.find((r:any)=>r.id===scenario);
 $: envelope=robust?.classificationUncertainty.find((r:any)=>r.name===neighborhood);
 $: audit=story.measurement;
 $: row=audit?.neighborhoods.find((h:any)=>h.name===neighborhood);
 $: hood=story.neighborhoods.find((h:any)=>h.name===neighborhood);
 const fmt=(v:number|null,d=2)=>v==null?'Unavailable':v.toFixed(d);
</script>
<section class="analysis-checks" id="analysis-checks" aria-labelledby="checks-title">
 <p class="eyebrow">METHODS &amp; SENSITIVITY</p><h2 id="checks-title">How much do the methods matter?</h2>
 <p>Street length and ACS denominators have been recalculated from the frozen source snapshots. Tow observations remain unchanged.</p>
 {#if audit}
 <details open><summary>Measurement precision: before and after</summary>
 <p>{audit.segments.toLocaleString()} records screened. {audit.excludedSegments.toLocaleString()} are outside the public surface-street scope and {audit.skipped.length} have unusable length or geometry. Every eligible path is clipped. {audit.crossingSegments.toLocaleString()} records span multiple neighborhoods; {audit.multipartSegments} contain multiple parts. Street length is divided at full-resolution neighborhood boundaries. Shared boundary portions are split equally.</p>
 <p>Of {fmt(audit.sourceKm)} source km, {fmt(audit.allocatedKm)} km fall inside neighborhoods and {fmt(audit.outsideKm)} km remain outside. Length is conserved. This is street centerline exposure, not parkable curb or individual towing risk.</p>
 <label>Compare neighborhood <select bind:value={neighborhood}>{#each story.neighborhoods as h}<option value={h.name}>{h.name}</option>{/each}</select></label>
 {#if row}<!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard users need to scroll wide data tables.) --><div class="table-scroll" tabindex="0" role="group" aria-label="Measurement comparison"><table><thead><tr><th>Measure</th><th>Previous calculation</th><th>Recalculated</th></tr></thead><tbody><tr><th>Street km</th><td>{fmt(row.oldKm)}</td><td>{fmt(row.newKm)}</td></tr><tr><th>Snow tows / km</th><td>{fmt(row.oldRate)}</td><td>{fmt(row.newRate)}</td></tr><tr><th>Neighborhood type</th><td>{row.oldType??'Unavailable'}</td><td>{row.newType??'Unavailable'}</td></tr></tbody></table></div>{/if}
 <p>ACS percentages now use numerator ÷ matching denominator before rounding. Group profiles pool households for renters and car access, the poverty universe for poverty, and residents for age. Missing observations are excluded from both sums. The rounded percentages previously used population weights for all traits.</p>
 <!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard users need to scroll wide data tables.) -->
 <div class="table-scroll" tabindex="0" role="group" aria-label="ACS source uncertainty"><table><thead><tr><th>Trait</th><th>Estimate</th><th>Source MOE (pp)</th><th>Reliability</th><th>ACS period</th></tr></thead><tbody>{#each [['renters','Renter households'],['noVehicle','No vehicle'],['poverty','Poverty'],['age1824','Age 18–24']] as [key,label]}{@const m=hood?.acs?.[key]}<tr><th>{label}</th><td>{fmt(m?.value??null)}%</td><td>{fmt(m?.percentMoe??null)}</td><td>{m?.reliability??'Unavailable'}</td><td>{m?.period??'Unavailable'}</td></tr>{/each}</tbody></table></div>
 <p>MOE is the published ACS percentage-point margin of error, retained at its reported precision. Group margins are not inferred. Different ACS periods and the historical tow sample limit comparability.</p>
 <p><a href={`${base}/data/story.json`}>Download calculations, input hashes and source uncertainty (JSON)</a></p>
 </details>
 {/if}
{#if robust && result}
 <details open class="robustness"><summary>Do the findings survive different samples?</summary>
 <p>The same nine-event mapped sample is tested below. A scenario range is not a confidence interval. The chart's 95% bootstrap interval resamples neighborhoods and does not include ACS measurement error or missing events.</p>
 <label>Test an ACS indicator <select bind:value={indicator}>{#each robust.indicators as r}<option value={r.key}>{r.label}</option>{/each}</select></label>
 <div class="results" aria-live="polite"><p><strong>All usable neighborhoods:</strong> ρ {fmt(result.rho)} · n = {result.n}</p><p><strong>High / Medium ACS reliability only:</strong> ρ {fmt(result.reliableRho)} · n = {result.reliableN}; {result.excludedN} excluded.</p><p><strong>Remove one event at a time:</strong> ρ {fmt(result.omitMin)} to {fmt(result.omitMax)}.</p></div>
 <p>The reliability filter changes the neighborhood sample, so the difference cannot be attributed solely to measurement error. These results describe associations; they do not identify the people towed or establish causation.</p>
 <!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard scrolling for the event comparison table.) -->
 <div class="table-scroll" tabindex="0" role="group" aria-label="Leave one event out"><table><thead><tr><th>Event omitted</th><th>Mapped records removed</th><th>Remaining records</th><th>ρ</th><th>Top 10 retained</th></tr></thead><tbody>{#each robust.omitEvents as event}<tr><th>{event.label}</th><td>{event.removedMapped.toLocaleString()}</td><td>{event.remainingMapped.toLocaleString()}</td><td>{fmt(event.associations[indicator].rho)}</td><td>{event.top10Overlap} / 10</td></tr>{/each}</tbody></table></div>
 <p>Top 10 means neighborhoods ranked by tows per corrected street-km, compared with all nine events. Alphabetical order breaks ties. The 68 unmapped citywide records never enter this neighborhood analysis.</p>
 </details>
 <details open><summary>How sensitive are the neighborhood types?</summary>
 <p>Change one cutoff by five percentage points, keeping the other cutoffs and their priority unchanged. These are analyst-selected scenarios, not optimized categories.</p>
 <label>Classification scenario <select bind:value={scenario}>{#each robust.thresholds as s}<option value={s.id}>{s.label}</option>{/each}</select></label>
 {#if scenarioResult}<p aria-live="polite"><strong>{scenarioResult.changed.length} neighborhoods change type.</strong> {scenarioResult.changed.join(', ')||'No changes.'}</p>
 <!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard scrolling for scenario comparisons.) -->
 <div class="table-scroll" tabindex="0" role="group" aria-label="Threshold sensitivity"><table><thead><tr><th>Type</th><th>Neighborhoods</th><th>Baseline snow share</th><th>Scenario snow share</th><th>Scenario street share</th></tr></thead><tbody>{#each scenarioResult.groups as g}<tr><th>{g.type}</th><td>{g.neighborhoods}</td><td>{fmt(story.neighborhoodTypes.find((t:any)=>t.type===g.type)?.snowShare)}%</td><td>{fmt(g.snowShare)}%</td><td>{fmt(g.streetShare)}%</td></tr>{/each}</tbody></table></div>{/if}
 <h3>What if ACS estimates vary within their reported margins?</h3>
 <p>{robust.classificationUncertainty.filter((r:any)=>r.possibleTypes?.length>1).length} neighborhoods can take more than one type within this envelope; {robust.classificationUncertainty.filter((r:any)=>r.possibleTypes===null).length} lack the required estimates or margins.</p>
 <p><strong>{neighborhood}:</strong> {envelope?.possibleTypes?.join(' · ')??'Unavailable because an estimate or margin is missing.'} Use the neighborhood selector above to inspect another area.</p>
 <p>{robust.uncertaintyNote}</p>
 </details>
 {/if}
</section>
<style>
 .analysis-checks{max-width:1140px;margin:56px auto;padding:28px;color:#173449;background:#f1f6f7;border-radius:12px;line-height:1.6}.results{padding:12px 18px;border-left:4px solid #2f7db8;background:white}.analysis-checks h2{font-size:clamp(26px,4vw,40px);line-height:1.2;margin:10px 0 20px}.eyebrow{font-size:12px;font-weight:700;letter-spacing:.12em}details{border-top:1px solid #b4c5cb;padding:18px 0}summary{cursor:pointer;font-weight:700;font-size:20px;min-height:44px}label{display:block;font-weight:600;margin:16px 0}select{display:block;max-width:100%;min-height:44px;padding:8px;font-size:16px}.table-scroll{overflow:auto;margin:18px 0}table{border-collapse:collapse;width:100%;font-size:15px}td,th{padding:10px;text-align:left;border-bottom:1px solid #c5d2d6;min-width:90px}a{color:#184e77;text-decoration:underline}select:focus-visible,summary:focus-visible,.table-scroll:focus-visible{outline:3px solid #a8343e}@media(max-width:600px){.analysis-checks{margin:28px 12px;padding:18px}td,th{padding:8px}}
</style>
