
# Unified offline data and historical exploration

The canonical entry point is `python scripts/data_pipeline.py build` (or `npm run data:build` in an activated Python environment). Install `scripts/requirements-measurement.txt`; Node 20+ is also needed for final contracts. This command does not download observations. All task caches/build artifacts stay in the configured workspace.

## Inputs and profiles

`config/data-profiles.json` defines the frozen nine-event main/extension profile, ten-event 3D profile and 29-event historical timeline. `config/source-lock.json` locks the snapshots. Historical point geometry and full-resolution current boundaries are the source of neighborhood counts, using the same conservative spatial-assignment helper as the 3D adapters. Boundary ambiguity, invalid coordinates and missing locations remain unmatched.

The existing ACS/tract datasets in `datasetsForFP2/prepared/web-inputs/` and the historical police comparison, annual report and timeline seed in `datasetsForFP2/prepared/web-inputs/comparison-story.json` (main commit 136970a, 1,262 winter police-stop tows) are frozen processed inputs. The original `output/fp4-measurement/baseline-story.json` is used only for the before/after measurement audit. This pipeline does not claim to re-acquire or reconstruct those original external analyses. Street clipping, ACS pooling and robustness are recomputed using their locked inputs. Only neighborhood aggregates are published.

The 3D builder no longer requires the absent `docs/snow-data-verification-2026-10-06.json`; its audited event metadata is in the shared profile. Source IDs distinguish both Jane events by year. Profile changes are deliberate analytical changes, not an automatic expansion of the narrative's sample.

## Generation and failure behavior

A staging directory under `artifacts/pipeline/` receives frozen inputs and generators. Build all profiles, recompute precision/robustness, rebuild 3D data and exports, verify main/3D overlaps for every neighborhood/day, validate the complete web contract, and create the manifest before replacing outputs. Replacement errors roll back already-written files. The manifest is written last so the browser rejects any mixed bundle during replacement. Staging cleanup is restricted to its verified task directory.

`python scripts/data_pipeline.py check` regenerates in staging and compares all outputs without replacing them. `npm run data:verify` cheaply checks the stored input/generator/output fingerprints. Source and receipt hashes normalize CRLF to LF and use portable paths; runtime manifest fingerprints still verify actual bytes delivered to browsers. Updating input locks requires the explicit `python scripts/data_pipeline.py lock` command after reviewing the changed snapshots and profiles.

Legacy root and demo build commands delegate to the unified offline pipeline. Main and 3D builds and extension packaging require the same verified release. CI checks reproducibility. The old source-audit workflow now verifies locked snapshots read-only instead of downloading data and committing a partial update to main.

## Historical explorer

Click or keyboard-activate a timeline column (or a mobile table event) to open that event's historical map. Choose a winter, event and rule day; switch between count and share of mapped records; inspect exact neighborhood values; compare two historical events or play chronologically. Shared linear domains cover all eligible events for the chosen rule day/measure. Playback skips unavailable maps, stops at the end or when the page is hidden, and is disabled under reduced motion. Manual navigation remains available.

Spatial eligibility requires unique source identifiers, supported WGS84 geometry, reconciled three-day totals and at least 80% mapped coverage. This is a declared display threshold, not an estimate of address accuracy. All 29 events retain city totals; 28 qualify for maps. Kasota 2019/20 has no stored locations matching the neighborhood boundaries and its map is unavailable, not a zero-count map. Grant maps 1,556/1,736 (89.63%); Polk maps 1,380/1,480 (93.24%). Current boundaries and incomplete historical coverage limit time comparisons.

The fixed nine-event dashboard, story associations, thresholds and robustness sample are unchanged. Historical comparison uses each event's own mapped denominator; it does not infer an individual towing risk or a causal time trend.

## Verification

Final checks: 24 root Python tests and 16 3D Python tests; 8 loading/history Node tests, 39 research Node tests, 14 extension tests and 22 3D tests; 23 Edge browser cases on the main site, including five historical exploration cases. Main and 3D Svelte diagnostics have zero errors/warnings. Both production builds and artifact preflights passed; the existing 3D bundle-size advisory remains. Desktop comparison and mobile historical screenshots were inspected. The offline build/check pair regenerated identical output hashes. Replacement rollback was exercised with an injected filesystem failure.

Browser coverage includes history eligibility, fixed scales, day-share denominators, desktop keyboard and mobile timeline activation, filter synchronization, playback skipping/visibility cleanup/reduced motion, plus the previous camera/navigation/loading tests. Physical-camera usability and real participant evaluation are not claimed.
