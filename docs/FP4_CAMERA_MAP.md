# FP4 camera input and comparable map scales

Local implementation based on main 7be93be5af9feec8094c368fbd28ebeb735b71d7. No deployment is implied.

## Camera interaction

In the main dashboard, choose **Enable camera** and grant browser permission. Keep the device and background still. Wave within the left, center or right outlined zone for about one second to select Day 1, 2 or 3. The preview is mirrored and zone names match screen positions. The existing day controls and nearby alternative buttons remain available. A 1.8-second cooldown prevents repeated rapid changes.

This is frame-difference motion input, not finger counting or hand recognition. Movement elsewhere in the scene can trigger it; dim light, a moving camera or a busy background can prevent detection. Whole-frame and ambiguous motion are rejected. No model or external script is downloaded.

Only video is requested, after an explicit click. Frames are processed locally in memory, with no recording or upload. Stop, page hide, navigation/unmount, track disconnect and startup failure release the stream. Cancellation also releases a permission response arriving later. HTTPS or localhost is required by getUserMedia; permission denial or missing hardware preserves manual controls. API reference: https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia

## Map scales

StoryGraphic serves both the scroll story and Findings Explorer. Snow and police-stop tow share maps now use one domain computed from both datasets, rounded upward to a readable bound, and the same sequential color ramp. Color varies linearly with percentage. Three legend stops use exactly the same function as map marks. The gap map retains a symmetric, zero-centered diverging scale in percentage points; street intensity has its own data-covering range. Missing values are distinct from zero. Notes explain differing denominators and that police-stop tows are not a census of ordinary towing.

## Verification

- `npm run check`: zero errors and warnings.
- 42 Node tests passed, including motion thresholds, persistence/cooldown, real-data domains and color/legend agreement.
- Project-subpath production build completed.
- Five focused Edge browser scenarios passed across initial run and targeted rerun: actual synthetic video-frame selection, denied permission/mobile manual controls, late permission cancellation, page-hidden cleanup, rendered map colors/legend.
- Test camera streams are generated in-browser from canvas; these checks do not certify physical-webcam usability or constitute participant evaluation.
- Browser scripts: `npm run qa:fp4`; set PW_CHANNEL=msedge to use installed Edge. Set PAGES_BASE_PATH consistently with the build. Existing general browser CI also discovers e2e/fp4.spec.mjs.

Before a presentation, test a real camera in the classroom lighting and confirm that waving in each zone changes the linked map. No user camera was activated during automated QA.
