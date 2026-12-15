# FP4 sample scope, narrative precision and sources

The current FP4 release includes [team roles](TEAM_CONTRIBUTIONS.md), acknowledgements and [AI assistance](AI_DISCLOSURE.md). See the [published site](https://qinyangtan.github.io/minneapolis-snow-emergency-tows/#sources-credits) for individual sources and [Pages history](https://github.com/QinyangTan/minneapolis-snow-emergency-tows/actions/workflows/pages.yml) for deployment status.

## Historical implementation notes after cdfe55f

The following notes describe the scope of the earlier local change.

- Sample guide distinguishes 29 timeline events, 19 timed events, the frozen nine-event neighborhood dashboard, and the separate ten-event 3D collection. The latter adds Omega and totals 6,118 records (6,050 mapped, 68 unmatched), reconciled directly with its checked-in JSON.
- Each story/explorer view has an appropriate scope note. The dashboard introduction explains the transition from the 29-event timeline to nine events and distinguishes 5,423 citywide records from 5,355 mapped records. Annual totals are separately identified.
- Police-stop comparisons are labeled consistently rather than described as all everyday towing. Exclusions use stored event windows, not a complete declaration calendar. Existing data keys remain unchanged for compatibility.
- Weather, time-trend and neighborhood-characteristic statements are qualified as sample observations/associations. Visitor parking is explicitly untested. The When / Where / Why structure remains; Why does not claim causation.
- Sources & Credits is available in the default view without opening the deep dive. It cites official data, individual dashboard layers, snapshots and methods, NOAA, annual reports, frameworks/fonts and documented course design references. The annual-report retrieval limitation is retained. Actual AI assistance is disclosed without inventing teammate authorship or course-funded session use.
- No analysis was regenerated and no source observations or statistical values were altered. The independent 3D app receives a text-only sample note; its Svelte component was compiled as a check.

Validation evidence is in the task WORK_PROGRESS.md. No merge or deployment is implied by these local changes.
