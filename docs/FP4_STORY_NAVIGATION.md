# FP4 story navigation and mobile readability

Implemented locally on top of 9ba04de. This change does not publish the website.

## Reading and presenting

The scroll story now has native chapter buttons (The hook / When / Where / Why / Explore), Previous / Next controls, a numbered current-step announcement, and Replay animation. First/last-step controls disable at the boundary. Desktop scrolling remains available and updates the same state. Chapter/step actions move directly to the corresponding desktop narrative step; a short observer guard avoids a stale scroll callback overriding the clicked destination.

At widths of 900 px or less, the story becomes a step reader: controls, current narrative, then the chart. The previous tall sticky chart and overlapping long-scroll narrative are replaced with normal document flow. Keyboard users can activate the buttons normally. Selected neighborhoods persist across navigation and replay.

Replay resets the existing visual layers without changing their data or the global neighborhood selection, then reruns CSS transitions. Scatter replay moves dots from map centroids; share-map replay transitions from the comparison view; bars regrow from their initial state. The Findings Explorer also has a replay button. Both replay controls respect the system reduced-motion preference and explain why replay is disabled. Old hover readouts clear when the requested chart changes.

## Small-screen charts

Maps use a map-only SVG viewport, with HTML legends, full neighborhood labels, exact-value panels and tappable ranking rows below. The select control covers all neighborhoods and links the same selection to the dashboard. Missing numbers display as unavailable rather than zero.

Other charts retain full-size SVG coordinates in a horizontally scrollable, keyboard-focusable viewport. Native HTML alternatives supply annual counts, hourly counts, storm counts, type/group shares and scatterplot correlations. All 11 Findings Explorer views have readable supporting content. No body-level horizontal scrolling is introduced at tested 320 px and 390 px widths.

## Verification

- Svelte check: zero errors and warnings.
- 11 focused story/data/control unit tests passed.
- 10 Edge browser scenarios passed: the previous camera, map-scale and Pages smoke tests plus four mobile/navigation/replay scenarios.
- New scenarios cover full community names and selection persistence; all 11 explorer views at 320 px; keyboard chart panning; desktop chapter/keyboard/scroll synchronization; a measured bar transform during replay and its final state; reduced-motion behavior.
- Production project-subpath build and Pages artifact preflight passed.
- Screenshots under artifacts: fp4-mobile-story-navigation.png, fp4-mobile-hour-values.png, fp4-desktop-story-controls.png.

Run the suite with `npm run qa:fp4`; set PW_CHANNEL=msedge for installed Edge, and match PAGES_BASE_PATH to the production build. Browser evidence is automated; no human participant study is claimed.
