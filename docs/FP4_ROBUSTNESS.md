# FP4 robustness and uncertainty

The new Methods & sensitivity panel accompanies the current corrected web data and is linked from story/explorer scope notes. It lets readers change the indicator, inspect all nine leave-one-event-out comparisons, choose eight one-cutoff-at-a-time scenarios, and inspect ACS source margins and possible classifications by neighborhood. Original chart observations are preserved; scenarios are explicitly separate.

## Calculations

- Outcome: mapped snow tow records / corrected street km, by neighborhood. Spearman uses average ranks for ties, complete pairs and null for degenerate comparisons.
- Sample sensitivity: omit each of nine dashboard events, subtract mapped neighborhood counts, recompute correlations and top-ten intensity overlap. Unmapped records never enter. Ties use alphabetical neighborhood order.
- Source reliability: keep only High/Medium for the selected ACS trait and report both coefficient and sample size. This changes population composition and is not a causal estimate of measurement error.
- Threshold sensitivity: eight scenarios, ±5 percentage points for each of student (25), renter (60), poverty (20) and homeowner (40) cutoffs. One cutoff changes at a time; rule precedence stays fixed. Every scenario reconciles its 86 eligible neighborhoods and share denominators.
- Measurement uncertainty: classification possibilities across each trait's estimate ± published MOE, clipped to 0–100%. Decision boundaries are enumerated, including both sides. Missing MOE remains unknown. Independent ranges are not a joint confidence region or probability. The existing seeded neighborhood-bootstrap intervals remain distinct and exclude ACS input error and missing-event uncertainty.

## Results in the frozen sample

No-vehicle association is 0.470 across 86 neighborhoods; leave-one-event-out range 0.432–0.482; High/Medium subset 0.210 across 51 neighborhoods. Renter subset 0.277 (80), poverty subset 0.181 (69), age subset 0.134 (62). Do not generalize a subset change to the whole population. Forty-one neighborhoods permit multiple classifications within the ACS range envelope; one lacks required data. All results are descriptive, not evidence identifying who was towed or why.

## Reproduction and verification

Use the Python environment described in FP4_MEASUREMENT.md. `python scripts/fp4_measurement.py` now also regenerates robustness; `python scripts/fp4_robustness.py` reruns sensitivity only. Then run `npm run qa:data`. Outputs are in `story.json` and `output/fp4-measurement/robustness.json`; input hashes and formulas are retained. A complete repeat regeneration was byte-identical for story, context, precision audit and robustness output.

Final validation: 9 Python cases, 43 Node cases, 18 Edge browser cases; Svelte zero errors/warnings; project-subpath production build and Pages preflight; mobile precision and sensitivity screenshots inspected. No human participant evaluation, merge to main or public deployment was performed. Camera regression uses synthetic video, not a physical-camera usability study.
