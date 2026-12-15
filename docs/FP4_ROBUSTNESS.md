# FP4 robustness and uncertainty

The new Methods & sensitivity panel accompanies the current corrected web data and is linked from story/explorer scope notes. It lets readers change the indicator, inspect all nine leave-one-event-out comparisons, choose eight one-cutoff-at-a-time scenarios, and inspect ACS source margins and possible classifications by neighborhood. Original chart observations are preserved; scenarios are explicitly separate.

## Calculations

- Outcome: mapped snow tow records / corrected street km, by neighborhood. Spearman uses average ranks for ties, complete pairs and null for degenerate comparisons.
- Sample sensitivity: omit each of nine dashboard events, subtract mapped neighborhood counts, recompute correlations and top-ten intensity overlap. Unmapped records never enter. Ties use alphabetical neighborhood order.
- Source reliability: keep only High/Medium for the selected ACS trait and report both coefficient and sample size. This changes population composition and is not a causal estimate of measurement error.
- Threshold sensitivity: eight scenarios, ±5 percentage points for each of student (25), renter (60), poverty (20) and homeowner (40) cutoffs. One cutoff changes at a time; rule precedence stays fixed. Every scenario reconciles its 86 eligible neighborhoods and share denominators.
- Measurement uncertainty: classification possibilities across each trait's estimate ± published MOE, clipped to 0–100%. Decision boundaries are enumerated, including both sides. Missing MOE remains unknown. Independent ranges are not a joint confidence region or probability. The existing seeded neighborhood-bootstrap intervals remain distinct and exclude ACS input error and missing-event uncertainty.

## Results in the frozen sample

<!-- Generated from static/data/story.json by npm run docs:robustness -->
Spearman correlations use mapped tow records per corrected street kilometer. Coefficients are rounded to three decimals.

| ACS indicator | All pairs | ρ | Leave-one-event-out ρ | High/Medium pairs | High/Medium ρ |
| --- | ---: | ---: | ---: | ---: | ---: |
| Households without a vehicle | 86 | 0.489 | 0.448 to 0.503 | 51 | 0.240 |
| Renter households | 86 | 0.373 | 0.322 to 0.396 | 80 | 0.297 |
| People below poverty | 86 | 0.340 | 0.291 to 0.366 | 69 | 0.220 |
| Residents aged 18–24 | 86 | 0.301 | 0.256 to 0.318 | 62 | 0.164 |

Neighborhoods with multiple possible classifications within the ACS margins of error: 41. Missing required data: 1.
Filtering on reliability changes the sample. Neighborhood associations cannot identify individual drivers or explain why their vehicles were towed.

## Reproduction and verification

Use the Python environment in [FP4_MEASUREMENT.md](FP4_MEASUREMENT.md). Run `python scripts/fp4_measurement.py` to regenerate measurement and robustness together or `python scripts/fp4_robustness.py` for sensitivity alone. The results are in `static/data/story.json` and `output/fp4-measurement/robustness.json`.

Run `npm run docs:robustness` after updating the data. The command refreshes only the results section above. Run `npm run qa:data` to validate the release and `npm run qa:research` to check the analysis and catch outdated results before deployment.
