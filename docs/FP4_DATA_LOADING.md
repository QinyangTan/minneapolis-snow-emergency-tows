# FP4 verified data loading

Both routes load one atomic dataset bundle. Required JSON is checked for numeric domains, identifiers, totals, geography, cross-file joins and SHA-256 release consistency before any chart appears. The build regenerates the deterministic manifest and rejects invalid inputs. Runtime errors (404, malformed JSON, mismatched files, offline and 15-second timeout) expose a retry control; cancellation and unmount abort outstanding work. The manifest detects mixed deployments, not malicious modification or source truth.

Validation: Svelte 0 errors/warnings; project-path production build and Pages preflight; four Node contract/loading tests; all 15 Edge cases (including five injected failures with successful retry). Synthetic camera tests remain distinct from physical webcam testing.

Run `npm run qa:data`, `npm run check`, production build, and `npm run qa:fp4` (PW_CHANNEL=msedge on this machine). Personal/team credits remain skipped at the user's request.
