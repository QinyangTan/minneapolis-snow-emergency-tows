# Three Days, Three Rules

**[Open the FP4 interactive story](https://qinyangtan.github.io/minneapolis-snow-emergency-tows/)** · **[Explore in 3D](https://qinyangtan.github.io/minneapolis-snow-emergency-tows/3d/)** · [Team and sources](https://qinyangtan.github.io/minneapolis-snow-emergency-tows/#sources-credits)

Start with the 29-event timeline, compare the historical maps, or go directly to the [linked dashboard](https://qinyangtan.github.io/minneapolis-snow-emergency-tows/#focus-dashboard). The dashboard covers nine emergencies. The 3D view includes a tenth event, Omega.

### FP4 release · December 2026

[Current main branch checks](https://github.com/QinyangTan/minneapolis-snow-emergency-tows/actions?query=branch%3Amain) · [Pages deployment history](https://github.com/QinyangTan/minneapolis-snow-emergency-tows/actions/workflows/pages.yml) · [Team roles](docs/TEAM_CONTRIBUTIONS.md) · [AI assistance](docs/AI_DISCLOSURE.md)

Use [Findings](https://qinyangtan.github.io/minneapolis-snow-emergency-tows/#findings-explorer) to change indicators and [Methods](https://qinyangtan.github.io/minneapolis-snow-emergency-tows/#methods) for interpretation. To compare small values within a single day, choose **Fit current selection** in the scatterplot. Switch back to **Shared scale** before comparing across filters. Dashboard links preserve filters. In 3D you can return to the original dashboard or send your current selection back. Omega belongs to the 3D collection.

[Download the analysis CSV](https://qinyangtan.github.io/minneapolis-snow-emergency-tows/data/neighborhood-analysis.csv) for the nine-event sample. It includes corrected street kilometers, unrounded ACS percentages, survey periods, margins and reliability. Divide mapped snow tows by street kilometers and use complete pairs to reproduce the Spearman coefficients. The separate legacy CSV retains rounded source percentages. After a data rebuild run `npm run data:csv`, `npm run docs:robustness` and `npm run qa:research`. The Python test in `tests/test_analysis_csv.py` independently checks the four estimates and their reliability subsets.

**Visualizing Minneapolis Snow Emergency Tows** · CSCI 5609 Final Project

An interactive, evidence-driven visual story about how Minneapolis towing patterns change between Snow Emergency Days 1, 2, and 3, and which neighborhoods repeatedly appear or rank prominently across separate emergencies.

## Reproducible data and historical maps

The historical explorer connects all 29 timeline events to a spatial audit: 28 maps are available, with winter/day controls, shared scales, event comparison and playback. The original nine-event dashboard remains a separate sample.

All data builds now use the [unified offline pipeline](docs/FP4_PIPELINE_HISTORY.md): activate a Python environment with `scripts/requirements-measurement.txt`, run `npm run data:build`, then `npm run data:check`. `npm run data:verify` checks the locked release before site/3D/extension builds. Snapshot acquisition and source-lock changes require explicit review.

## FP2 — neighborhood economics and towing

**[Download the 15-slide English presentation and runnable demo](deliverables/FP2/README.md)** · [All collected datasets](datasetsForFP2/README.md) · [Implementation and methods](docs/FP2_IMPLEMENTATION.md)

The new `/fp2/` explorer links a neighborhood map, socioeconomic scatterplot and event/day details. It adds population adjustment, six context indicators, 121-tract per-capita income and 2024 traffic sites. Ordinary-day actual towing remains explicitly deferred because no complete verified public log with reasons was found. Use the prebuilt demo ZIP for an immediate local demonstration.

## See the linked visualization in action

![Real Chromium capture of the CSCI 5609 compact dashboard: select Bridge, highlight Day 2, inspect a Minneapolis neighborhood, and brush events by Day 2 share](docs/demos/linked-dashboard-brushing.gif)

**A genuine Chromium recording of the working website** (not a generated mockup or stitched static screenshots). The site loads the processed official Minneapolis City data.

**[Try the linked dashboard](https://qinyangtan.github.io/minneapolis-snow-emergency-tows/#focus-dashboard)**

| Try this | What links together |
|---|---|
| **Choose Bridge** in the event roster | Citywide total changes to **852** records; day composition and neighborhood map update together |
| **Choose Day 2**, then click **Marcy Holmes** | The selected day, mapped neighborhood count and detail focus coordinate |
| **Brush the Day 2 share from 40% to 55%** | **3 of 9** historic events remain highlighted; the other six fade, without inventing a combined storm |
| Select **Explore all charts ↗** | Reveal the event constellation, three comparable day maps, recurrence matrix, threshold sensitivity, and pairwise comparisons; the brush state is shared |

The default view includes the guided story and a compact dashboard. Three shades of blue identify the rule days. Labels, selection outlines and accessible controls supplement color.

**Scope:** 5,423 City tow records from nine historical emergencies, with 87 neighborhood polygons and 68 records without a matched map neighborhood. **Citywide totals and mapped counts have different denominators.** Brushing is an event-selection highlight, not a causality, significance, or individual towing-risk claim.

For current results, use [Chromium regression checks](https://github.com/QinyangTan/minneapolis-snow-emergency-tows/actions/workflows/browser-qa.yml) and [3D checks](https://github.com/QinyangTan/minneapolis-snow-emergency-tows/actions/workflows/winter-3d-qa.yml). Earlier GIF recordings illustrate prior releases.

[Interaction design rationale](docs/VISUAL_STORY_REDESIGN.md) · [Data limitations](docs/FINDINGS.md) · [Course rubric alignment](docs/RUBRIC_TRACEABILITY.md)

## Research-grade analysis and accountability

This is a **descriptive interactive data story**, not a live parking predictor. The application answers three distinct questions using different evidence: day-by-day patterns, neighborhoods with recurring **prominence** (not just presence), and variation between distinct Snow Emergencies. See [method and submission-readiness matrix](docs/RUBRIC_TRACEABILITY.md) for evidence, explicit limitations, and the verified Fall 2026 CSCI 5609 Canvas rubric.

The recurrence matrix reports both *ANY RECORD* (one or more tows) and *PROMINENT* (top 5/10/15 neighborhoods by observed event-specific tows, with at least five records, retaining cutoff ties). The selector lets readers assess threshold sensitivity. Event comparisons use a symmetric 0–1 Jensen–Shannon divergence of either three-day shares or mapped neighborhood shares; each mode states its denominator. **Neither descriptive measure establishes towing risk or causation.**

Team roles and acknowledgements are available in [Team contributions](docs/TEAM_CONTRIBUTIONS.md). The [AI disclosure](docs/AI_DISCLOSURE.md) distinguishes automated assistance from team responsibilities.


**Evaluation resources** · The [facilitator kit](docs/USER_EVALUATION_SESSION_KIT.md) includes six tasks and an [observation template](docs/evaluation/evaluation-template.tsv). Use `npm run evaluation:report -- /path/to/private-study.tsv` with genuine anonymous observations. Automated checks measure program behavior. Participant outcomes require separate evidence.

## Optional Google Maps browser overlay (experimental)

<details>
<summary>Watch the separate Google Maps extension running on the real Google Maps website</summary>

**Watch the extension run directly on the real Google Maps website:** observed tow-count choropleth, Day 1–3 comparisons, neighborhood recurrence and interactive map navigation. This is a Chrome/Edge extension demo; the separate [live project website](https://qinyangtan.github.io/minneapolis-snow-emergency-tows/) remains accessible without an extension.

![Animated real-browser Google Maps extension demo: 87 neighborhood tow overlays, Bridge Day 2, Marcy Holmes inspection, recurring hotspots, Top-10 prominence, event fingerprints, native zoom and pan](docs/demos/google-maps-extension-demo.gif)

**Captured from actual `google.com/maps` with the Chrome MV3 extension loaded (no substituted map pages).** The GIF shows count colors and legend, Day 2 event filtering, neighborhood inspection, cross-event recurrence/Top K, nine-event fingerprints, and native Google Maps zoom/pan. Short cuts between genuine captured UI states are video editing, not simulated map data. [Installation & methodology](extension/README.md) · [Run the standalone interactive story](https://qinyangtan.github.io/minneapolis-snow-emergency-tows/).

</details>

A new [Chrome/Edge Manifest V3 extension](extension/README.md) can show the project's observed tow-count choropleth **on top of the desktop Google Maps website**, together with an event/day selection panel. It bundles our own 87-neighborhood City GeoJSON offline and requests only `activeTab` + `storage`; it does not require a Google Maps API key.

**Alignment is a preview, not a guarantee:** the overlay projects from the map's visible URL camera, not an official Google Maps extension projection API. It automatically hides polygons when camera coordinates, north-up 2D orientation, or map bounds are unavailable. See [installation and QA limitations](extension/README.md); the [standalone story](https://qinyangtan.github.io/minneapolis-snow-emergency-tows/) remains the authoritative geographically self-contained visualization. Browser-extension source is independent of the course's FP1 PDF submission.

## Official course milestones

See the [milestone requirements](docs/RUBRIC_TRACEABILITY.md), [team roles](docs/TEAM_CONTRIBUTIONS.md) and [AI assistance disclosure](docs/AI_DISCLOSURE.md).

## Editorial visualization gallery (current website)

The application now features **nine multi-attribute event fingerprint cards**, a **nine-by-nine symmetric event-similarity matrix**, and **top-5/10/15 recurrence sensitivity slopegraphs**. These complement the linked three-day neighborhood maps, recurrence count matrix, day signatures and detailed event inspector. All values are computed from the verified Minneapolis City aggregates, rather than fabricated examples.

The design decisions, alternatives, quantitative encodings, interactions, keyboard behavior and data limitations are documented in [VISUAL_STORY_REDESIGN.md](docs/VISUAL_STORY_REDESIGN.md). The six earlier website GIFs below are recordings of actual Chromium interactions; the new linked-dashboard GIF above is separately recorded and verified.

## Course-grounded event constellation and coverage review

The new **Event Constellation** is a four-channel analytical plot developed after reading the CSCI 5609 lecture slides: quantitative x-position (Day 2's share of each event's *citywide* records), quantitative y-position (top-five neighborhood concentration among *mapped* records), proportional bubble area (event total), and hue (peak day). An equal-size mode reconfigures the encoding without changing the data; accessible event buttons link directly into all existing filters. The explicit citywide/mapped denominators prevent an especially tempting interpretation error. No population-level inference is made from nine selected emergencies.

The [course alignment audit](docs/COURSE_ALIGNMENT_AUDIT.md) records how the project applied lecture concepts at each milestone.

## Interpretable event comparisons and deployment readiness

The event JSD matrix now has a paired distribution view. Two colored points and an aligned axis show the actual **Day 1–3 shares**, or the **eight mapped-neighborhood shares with the largest percentage-point differences** between selected events. Each comparison displays its two denominators, the sign of the percentage-point change, and the citywide-vs-mapped scope — this makes the abstract similarity measure inspectable.

The [FP4 website](https://qinyangtan.github.io/minneapolis-snow-emergency-tows/) and its [3D view](https://qinyangtan.github.io/minneapolis-snow-emergency-tows/3d/) are published together from this repository. The [earlier dashboard build](https://github.com/QinyangTan/minneapolis-snow-emergency-tows-demo) is a historical release. See the [evaluation protocol](docs/USER_EVALUATION_PROTOCOL.md) for usability tasks.

## Animated demos

### New · Multi-attribute event fingerprints

Compare nine event signatures — size, Day 1–3 proportions, strongest neighborhood count, and geocoding coverage — then select events to filter the story.

![Real Chromium GIF: nine Snow Emergency event fingerprint cards and linked filters](docs/demos/event-fingerprint-gallery.gif)

### New · Pairwise similarity across nine events

An interactive symmetric 9×9 Jensen–Shannon divergence matrix. Switch from day composition to mapped neighborhood composition and select any pair.

![Real Chromium GIF: responsive event similarity matrix switching metrics and selected pairs](docs/demos/event-similarity-matrix.gif)

### New · Hotspot-threshold sensitivity

Compare neighborhood prominence at Top 5, Top 10 and Top 15 definitions; connect selected slopes back to the map explorer. These lines reflect a change of threshold, not time.

![Real Chromium GIF: hotspot recurrence sensitivity curves with neighborhood selections](docs/demos/hotspot-threshold-sensitivity.gif)

### Previous validated interaction demos


These GIFs are **recordings of real Chromium browser interactions** with the reproducibly processed Minneapolis City dataset. They are not generated illustrations or static mockups.

### 1. Three days, one comparable map scale

Inspect Day 1, Day 2, and Day 3 neighborhood concentrations side by side, with synchronized day highlighting and a shared scale.

![Real browser GIF showing three comparable Minneapolis Snow Emergency neighborhood maps](docs/demos/three-day-map-comparison.gif)

### 2. Linked event, day, and neighborhood exploration

Filter to Bridge, select Day 2, click Marcy Holmes, and inspect the associated observed tow count — then reset the explorer.

![Real browser GIF showing event, day, and neighborhood filter interactions](docs/demos/linked-event-neighborhood-explorer.gif)

### 3. Recurring neighborhood footprints and day signatures

Explore the neighborhood-by-event count matrix, choose a particular event and neighborhood, and sort 100%-normalized day profiles.

![Real browser GIF showing the recurring tow count matrix and normalized neighborhood profiles](docs/demos/recurrence-and-day-signatures.gif)

**Recording and validation:** `npm run qa:browser` tests desktop/mobile layout, linked filters, numerical reconciliation, keyboard actions, and automated WCAG serious/critical violations. `npm run demo:gifs` records actual Chromium videos before transcoding to looping GIF; `DASHBOARD_ONLY=1 npm run demo:gifs` records just the linked-dashboard tour. The video-to-GIF conversion does not alter any underlying City data.

## Reproducible findings

Read [the frozen-data results and interpretation notes](docs/FINDINGS.md) before drawing conclusions from a screenshot. A central finding is that the closest pair of events **changes with the comparison lens**: Howard–Bridge for three-day composition, but Bridge–Glenwood for neighborhood distribution. The app computes these pairings directly from the saved City aggregates, using an explicitly defined divergence metric.

## Research questions

1. How do observed towing patterns vary by Day 1, Day 2, and Day 3?
2. Which neighborhoods repeatedly appear as towing hotspots across distinct Snow Emergencies?
3. How different are individual Snow Emergencies in day composition and geography?

## Scope

Nine complete three-day emergencies: Dover, Jane, Lourdes, Northrop, Victory 1 (2022/23); Howard (2024/25); Bridge, Glenwood, Jefferson (2025/26). The FP1 proposal reports **5,423** tow records, **independently re-confirmed** from official City layers on October 7, 2026 (all nine event counts match). Victory 2 is intentionally excluded because its published layer is incomplete.

- Study **observed towing records**, not probability of a particular vehicle being towed.
- Spatial claims primarily use neighborhoods rather than apparent address-level precision; City layers warn about approximately 8–14% geocoding-address error.
- No predictive model, backend, real-time tracker, St. Paul expansion, or demographic inference.

## Application

- **SvelteKit + D3**, deployed as a [public GitHub Pages static app](https://qinyangtan.github.io/minneapolis-snow-emergency-tows/).
- **Python + requests + Shapely** data preparation; historical records are fetched from official ArcGIS FeatureServer endpoints, spatially joined to one neighborhood boundary definition, and exported as versionable summary JSON + GeoJSON.

### Run locally

Requires Node.js 20+:

```sh
npm install
npm run dev
```

The processed data is now committed: 5,423 citywide tow records, 87 neighborhood polygons; 68 geocoded points not located within a current neighborhood are retained in city totals but excluded from neighborhood map counts. If processed files are absent, the page explicitly falls back to the FP1 preliminary view.

### Regenerate data (network required)

Requires Python 3.11+:

```sh
python -m pip install -r requirements.txt
python scripts/build_data.py
python -m unittest discover -s tests -v
npm run check
npm run build
npm run qa:research
npm run qa:browser
```

The data pipeline fails loudly for ambiguous services, missing days, and invalid record geometry. Points outside the current City neighborhood polygons are retained in city totals, but excluded from neighborhood maps and disclosed in quality output. Inspect `static/data/quality.json` and review count differences from FP1 before using the generated maps as final evidence. The source-audit workflow publishes `static/data/summary.json`, `static/data/neighborhoods.geojson`, and `static/data/quality.json` only when all nine layer counts pass strict checks. It never exports raw address-level tow points.

## Project map

```text
src/routes/+page.svelte          Scrollytelling overview + linked filtering
src/lib/NeighborhoodMap.svelte  Keyboard-selectable D3 neighborhood choropleth
src/lib/DaySmallMultiples.svelte  Three comparable day maps with common legend\nsrc/lib/NeighborhoodMatrix.svelte  Event-by-neighborhood count matrix\nsrc/lib/DaySignatures.svelte  Normalized neighborhood composition\nsrc/lib/analytics.ts        Pure cross-view count/recurrence selectors\nsrc/lib/preliminary.ts      Clearly labeled FP1 fallback snapshot
scripts/build_data.py          ArcGIS acquisition / normalization / join / export
tests/                        Input and checked-in-output integrity tests
docs/DESIGN.md                 Storyboard, encodings, interaction, quality criteria
docs/DATA_CONTRACT.md          Schema, provenance and aggregation semantics
static/data/                   Generated public, aggregated data (not raw addresses)
```

## Official sources

- [Snow Emergency parking rules](https://www.minneapolismn.gov/getting-around/snow/snow-emergencies/snow-parking-rules/)
- [ArcGIS services directory](https://services.arcgis.com/afSMGVsC7QlRK1kZ/ArcGIS/rest/services/)
- [Minneapolis neighborhoods](https://services.arcgis.com/afSMGVsC7QlRK1kZ/ArcGIS/rest/services/Minneapolis_Neighborhoods/FeatureServer)
- [Bridge tow event example](https://services.arcgis.com/afSMGVsC7QlRK1kZ/ArcGIS/rest/services/Snow_Emergency_Bridge_Tows_2025/FeatureServer)

The primary design authority is the team's *CSCI5609 FP1 Snow Emergency Proposal* (October 2026). Substantive AI/agent contributions must be reported in accordance with course guidance.

## Working agreement

Do not publish false-precision dot maps, mislabel observed counts as risk, silently discard unmatched records, or claim an FP1 preliminary count has been independently revalidated. Always show source, unit of analysis, time coverage, and limitations. No raw address-level export in the public app.

## Interactive 3D map

**[▶ EXPLORE THE LIVE 3D WINTER CITY](https://qinyangtan.github.io/minneapolis-snow-emergency-tows/3d/)** · [Standalone data story source](demo/README.md)

This separate Three.js visualization uses a **ten-event / 6,118-record** collection, *not* the nine-event / 5,423-record sample of the main SvelteKit story. It adds an audited Omega event; do not combine counts from the two views without making the event selection explicit. Needle height represents observed Count or within-neighborhood day Share, not snow depth or per-vehicle towing risk.

### Genuine interactive demo GIFs — recorded from Chromium

**Orbit the city** — freely rotate the real neighborhood geometry, then switch between top and angled views.

![Actual Chromium GIF: rotate Minneapolis neighborhood 3D scene and change view](docs/demos/winter-3d-orbit.gif)

**Unfold three days** — reveal parallel views of the same city and compare daily counts with a shared scale.

![Actual Chromium GIF: unfold three Snow Emergency days in the same 3D city](docs/demos/winter-3d-three-days.gif)

**Compare two emergencies** — Bridge versus Howard, switching Count/Share and selecting the third day.

![Actual Chromium GIF: compare City event counts and shares side by side in 3D](docs/demos/winter-3d-event-comparison.gif)

[Live 3D demo](https://qinyangtan.github.io/minneapolis-snow-emergency-tows/3d/) · [Run locally](demo/README.md) · [Mobile screenshot](docs/screenshots/winter/mobile.jpg) · [Design review](docs/winter-design-review.md)

