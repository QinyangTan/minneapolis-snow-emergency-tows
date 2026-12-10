<script lang="ts">
  export let story:any;
  export let summary:any;
  const fmt=new Intl.NumberFormat('en-US');
</script>
<section class="sample-guide" aria-labelledby="sample-title">
  <h2 id="sample-title">Different views, different samples</h2>
  <p>The timeline, neighborhood dashboard and separate 3D demo use different event collections. Their totals should not be read as one continuous dataset.</p>
  <details><summary>See sample sizes, dates and denominators</summary>
    <dl>
      <dt>Timeline · 2015–2025</dt><dd>{story.storms.length} selected events; {fmt.format(story.totals.stormTows)} records. The export screens 34 historical layers for rule-day coverage, dates and snowfall availability. Having all three days does not prove every tow was recorded.</dd>
      <dt>Hourly chart · timed subset</dt><dd>{story.hours.storms.length} of those events retain usable call times ({fmt.format(story.hours.tows)} records). Events without usable times are excluded from this chart.</dd>
      <dt>Neighborhood dashboard · 2022–2025</dt><dd>{summary.events.length} fixed events; {fmt.format(summary.total)} citywide records. {fmt.format(story.totals.mappedSnowTows)} match a neighborhood; {summary.unassigned_neighborhood_count} do not. Map shares use mapped records, while day totals include unmatched records. Events: {summary.events.map((event:any)=>event.id).join(', ')}.</dd>
      <dt>Independent 3D demo · 2022–2025</dt><dd>10 selected events, including Omega in addition to the dashboard's nine; 6,118 citywide records, 6,050 mapped and 68 unmatched. It is a separate collection, not a replacement denominator for this story.</dd>
      <dt>Police-stop comparison · winter 2016–2026</dt><dd>{fmt.format(story.totals.ordinaryTows)} calls with a tow disposition, November–March, excluding the day before through Day 3 of stored event layers. This is a police-activity sample, not all ordinary towing. The stored layers are not a complete declaration calendar.</dd>
      <dt>Neighborhood context</dt><dd>87 mapped neighborhood polygons; 86 with usable context enter grouped/association analyses. Poverty uses ACS 2019–2023; population, tenure and vehicle access use ACS 2020–2024. These periods differ from individual tow events.</dd>
    </dl>
  </details>
</section>
<style>
  .sample-guide{margin:24px 5%;padding:18px 22px;border:1px solid #c4d6e4;border-radius:8px;background:#f4f8fb;color:#173449;scroll-margin-top:20px}h2{font-size:22px;margin:0 0 8px}p,dd{font-size:15px;line-height:1.65}summary{min-height:44px;padding:12px 0;cursor:pointer;font-weight:700}dt{font-weight:700;margin-top:14px}dd{margin:4px 0 16px}summary:focus-visible{outline:3px solid #a8343e;outline-offset:3px}@media(max-width:600px){.sample-guide{margin:20px 4%;padding:16px}}
</style>
