# Unified pipeline and historical exploration implementation plan

Goal: implement the user-approved recommendations 1 and 2, with existing sample scopes preserved.
Architecture: explicit profile configuration and locked frozen inputs; offline generation in a staging directory, shared point assignment, overlap reconciliation, deterministic output manifest, then transactional replacement. Dedicated 29-event historical explorer consumes audited aggregate counts, separate from the fixed nine-event causal-free narrative.
Tech stack: existing Python/Shapely/pyproj, Node manifest validation and Svelte/d3 maps. All task files remain under the existing D: task root.

- [x] Pipeline: profile configuration, snapshot lock, spatial aggregation and main/demo/extension reconciliation; stage all outputs before replacing; check mode proves reproducibility without changing public outputs. Fix missing demo audit-file dependency through profile metadata.
- [x] Historical data: check IDs, published Day, finite WGS84 coordinates, unique neighborhood assignment, city/mapped/day totals and explicit minimum 80% mapping coverage. Missing locations are not zero; unavailable events remain in timeline with reason. Publish no raw records.
- [x] UI: wire timeline click/keyboard to independent historical explorer; winter/event/day/metric controls, linked neighborhood inspection, fixed scales, A/B historical comparison, bounded playback with stop/hidden/unmount/reduced-motion behavior.
- [x] Validation: meaningful synthetic spatial and contract tests, frozen-profile overlap checks, deterministic pipeline check and failed-stage rollback; existing research/loading/browser tests plus historical interactions at desktop/mobile widths. Update progress and methods docs. No user evaluation, share/export feature, main merge or deployment.
