<script lang="ts">
  import {base} from '$app/paths';
  export let summary:any;
  const arc='https://services.arcgis.com/afSMGVsC7QlRK1kZ/arcgis/rest/services';
  const repo='https://github.com/QinyangTan/minneapolis-snow-emergency-tows';
  const team = [
    { name: 'Kun Chen', role: 'Tow records and missing location checks' },
    { name: 'Yiming Chen', role: 'User testing and the evaluation report' },
    { name: 'Kaiyi Guo', role: 'Neighborhood analysis and charts for the story' },
    { name: 'QinYang Tan', role: 'Linked dashboard and website deployment' },
    { name: 'Tianlin Lu', role: 'Camera controls and tests for day selection' },
  ];
  const sources=[
    {name:'City of Minneapolis · Snow Emergency tows and neighborhoods',url:arc+'?f=json',note:'Official published ArcGIS layers and neighborhood geometry. Event-level source links are listed below; matched and unmatched records use separate denominators.'},
    {name:'City of Minneapolis · Police Stop Data',url:arc+'/Police_Stop_Data/FeatureServer/0',note:'Calls with tow dispositions, filtered to November–March outside 37 known emergency windows through December 2025. This is not a general parking-enforcement log.'},
    {name:'City of Minneapolis · Neighborhood Explorer / ACS',url:'https://data.minneapolismn.gov/pages/minneapolis-neighborhood-explorer-dashboard',note:'2019–2023 poverty and 2020–2024 population, tenure and vehicle access estimates. Sampling uncertainty and differing periods limit interpretation.'},
    {name:'City of Minneapolis · Public Works street centerline',url:arc+'/PW_Street_Centerline/FeatureServer/0',note:'Eligible public surface-street paths clipped to full-resolution neighborhood boundaries; source length allocated by clipped fractions, boundary portions shared. Street-km is not parkable curb length.'},
    {name:'NOAA NCEI · GHCN-Daily, MSP station USW00014922',url:'https://www.ncei.noaa.gov/pub/data/ghcn/daily/all/USW00014922.dly',note:'Snowfall on Day 1 and the preceding two days. One airport station does not measure neighborhood snowfall.'},
    {name:'Minneapolis Traffic & Parking Services · 2024 accomplishments',url:'https://www.minneapolismn.gov/media/-www-content-assets/documents/2024-Accomplishments-TPS.pdf#page=23',note:'Annual context for 2023 and 2024, page 23; separate from event-level records.'},
    {name:'Minneapolis Traffic & Parking Services · 2025 accomplishments',url:'https://lims.minneapolismn.gov/Download/Agenda/8674/5908/TrafficandParkingServices-2025Accomplishments.pdf#page=21',note:'2025 annual context, page 21. The source audit records a retrieval restriction; this citation does not claim a new independent PDF verification.'}
  ];
</script>
<section id="sources-credits" class="credits" aria-labelledby="credits-title">
  <h2 id="credits-title">Sources &amp; Credits</h2>
  <p>Data providers, tools and design references used in this project. Linked metadata and processing code document how the displayed aggregates were prepared.</p>
  <h3>Brushing &amp; Linking · Team contributions</h3>
  <dl class="team">
    {#each team as member}
      <div>
        <dt>{member.name}</dt>
        <dd>{member.role}</dd>
      </div>
    {/each}
  </dl>
  <p>We thank Professor Qianwen Wang, the TAs and our classmates for their feedback.</p>
  <h3>Data and processing</h3>
  <ul class="source-list">{#each sources as source}<li><a href={source.url} target="_blank" rel="noreferrer">{source.name}</a><p>{source.note}</p></li>{/each}</ul>
  {#if summary}<details><summary>Individual dashboard event sources and boundaries</summary><ul>{#each Object.entries(summary.sources) as [name,url]}<li><a href={String(url)} target="_blank" rel="noreferrer">{name}</a></li>{/each}</ul></details>{/if}
  <p class="links"><a href={`${base}/data/story.json`}>Story aggregates and definitions</a> · <a href={`${base}/data/summary.json`}>Nine-event aggregates</a> · <a href={`${repo}/blob/main/scripts/fp2_final_data.py`}>Analysis methods</a> · <a href={`${repo}/blob/main/scripts/fp3_export_web_data.py`}>Story export</a> · <a href={`${repo}/tree/main/datasetsForFP2`}>Source snapshot archive</a></p>
  <h3>Software, typography and visual references</h3>
  <ul>
    <li><a href="https://github.com/sveltejs/svelte">Svelte</a> / <a href="https://github.com/sveltejs/kit">SvelteKit</a> for the interface, <a href="https://github.com/d3/d3-geo">D3 Geo</a> for geographic projection and paths, and <a href="https://github.com/vitejs/vite">Vite</a> for builds.</li>
    <li>The separate 3D demo uses <a href="https://github.com/mrdoob/three.js">Three.js</a> and <a href="https://github.com/d3/d3">D3</a>. Its published source links and geometry provenance are retained in the <a href={`${repo}/tree/main/demo`}>demo directory</a>.</li>
    <li><a href="https://fonts.google.com/specimen/DM+Sans">DM Sans</a> and <a href="https://fonts.google.com/specimen/Space+Grotesk">Space Grotesk</a>, served through Google Fonts.</li>
    <li>CSCI 5609 course materials on visual encoding, color, animation and coordinated views informed the design. The <a href={`${repo}/blob/main/docs/LECTURE_DESIGN_TRANSFER_2026-10-10.md`}>design-reference record</a> identifies the specific lecture references.</li>
    <li><a href="https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia">MDN getUserMedia documentation</a> informed camera input handling. Camera frames are processed locally without recording or upload.</li>
    <li>Charts and map marks are generated from data with SVG; the separate 3D scene uses City geometry. No third-party character model is used in these views.</li>
  </ul>
  <h3>AI assistance</h3>
  <p>ChatGPT and Codex assisted with code, data preparation, tests and documentation. See the <a href={`${repo}/blob/main/docs/AI_DISCLOSURE.md`}>AI contribution record</a>.</p>
</section>
<style>
  .team { max-width: 54rem; margin: 12px 0; font-size: 15px; line-height: 1.5; }
  .team div { display: grid; grid-template-columns: 10rem 1fr; gap: 0 1rem; padding: 10px 0; border-bottom: 1px solid #c3d4df; }
  .team dt { font-weight: 700; }
  .team dd { margin: 0; }
  @media (max-width: 560px) { .team div { grid-template-columns: 1fr; } }
  .credits{padding:48px 5%;background:#edf4f9;color:#173449;scroll-margin-top:20px;overflow-wrap:anywhere}.credits h2{font-size:30px;margin:0 0 12px}.credits h3{font-size:20px;margin-top:26px}.credits p,.credits li{font-size:15px;line-height:1.7}.credits ul{padding-left:22px}.credits li{margin:12px 0}.source-list li p{margin:4px 0}.credits a{text-decoration:underline;text-underline-offset:3px}.credits a:focus-visible,.credits summary:focus-visible{outline:3px solid #a8343e;outline-offset:3px}.credits summary{cursor:pointer;font-weight:700;padding:12px 0;min-height:44px}.links{max-width:90ch}
</style>
