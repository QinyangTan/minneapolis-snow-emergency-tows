<script lang="ts">
 import {base} from '$app/paths';
 export let story:any;
 let neighborhood='Marcy Holmes';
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
 <p>All {audit.segments.toLocaleString()} street records and every geometry part are included. {audit.crossingSegments.toLocaleString()} records span multiple neighborhoods; {audit.multipartSegments} contain multiple parts. Street length is divided at full-resolution neighborhood boundaries. Shared boundary portions are split equally.</p>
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
</section>
<style>
 .analysis-checks{max-width:1140px;margin:56px auto;padding:28px;color:#173449;background:#f1f6f7;border-radius:12px;line-height:1.6}.analysis-checks h2{font-size:clamp(26px,4vw,40px);line-height:1.2;margin:10px 0 20px}.eyebrow{font-size:12px;font-weight:700;letter-spacing:.12em}details{border-top:1px solid #b4c5cb;padding:18px 0}summary{cursor:pointer;font-weight:700;font-size:20px;min-height:44px}label{display:block;font-weight:600;margin:16px 0}select{display:block;max-width:100%;min-height:44px;padding:8px;font-size:16px}.table-scroll{overflow:auto;margin:18px 0}table{border-collapse:collapse;width:100%;font-size:15px}td,th{padding:10px;text-align:left;border-bottom:1px solid #c5d2d6;min-width:90px}a{color:#184e77;text-decoration:underline}select:focus-visible,summary:focus-visible,.table-scroll:focus-visible{outline:3px solid #a8343e}@media(max-width:600px){.analysis-checks{margin:28px 12px;padding:18px}td,th{padding:8px}}
</style>
