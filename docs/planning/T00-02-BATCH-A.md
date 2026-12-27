# T00-02 Batch A — execution evidence
Date: 2026-12-27. Branch: spike/t00-02-pwa. Source: spikes/t00-02-batch-a.
Status: automated feasibility demonstrated; physical iPhone acceptance pending. T00-02 remains open. Synthetic fixtures only.

| Spike | Evidence | Status |
|---|---|---|
| S01 | Next.js production build, manifest and 192/512 icons, explicit service-worker shell allowlist; real Chromium controller and offline reload | automated pass; trusted HTTPS and physical iOS install/update pending |
| S02 | Web Crypto round trip/wrong key/tamper/record binding; fake IndexedDB and real Chromium create/edit/reload, ciphertext/outbox inspection and logical purge; stale-session mutation rejection in emulator | automated pass; device storage eviction/recovery, threat review pending |
| S09 | Three themes, allowlisted persistence, WCAG contrast calculations for token pairs, reduced-motion CSS and browser computed duration, mobile width check | automated pass; physical VoiceOver/zoom review pending |

## Executed commands and results
Environment: Linux; Node v24.24.0; npm 11.21.3; Next.js 16.5.3; Playwright 1.62.1; headless Chromium 158.0.8127.0 (temporary @sparticuz/chromium 158.0.1 executable, not an application dependency). Standard Playwright browser download failed; initial separately started loopback server was unreachable, so the final test started Next and browser in the same command session. No claim of Safari or cross-browser validation.

- `npm test`: 5 tests, 5 pass, 0 fail, 0 skipped. Crypto (wrong key/tamper/record binding), IndexedDB emulator (ciphertext/outbox/purge/stale session), themes, contrast/reduced motion, manifest and service-worker VM allowlist.
- `NEXT_TELEMETRY_DISABLED=1 npm run build`: exit 0; optimized Next production build.
- `NEXT_TELEMETRY_DISABLED=1 npm start`, then `CHROMIUM_PATH=/tmp/chromium npm run test:browser`: exit 0 in same network namespace. Actual output: "PASS: Next shell, service worker, offline reload/edit, wrong-key rejection, ciphertext/outbox inspection, purge, theme persistence, reduced motion, mobile viewport." Offline create after purge was also asserted.
- No real user or account data, remote database, deployment, paid services, or production credentials.

## Physical iPhone acceptance checklist (not run)
On an owner-approved trusted HTTPS test origin with synthetic data only:
- [ ] Record iPhone model, iOS/Safari version, origin and build/cache version.
- [ ] Safari > Share > Add to Home Screen; verify icon, name, standalone launch and safe-area layout; capture screenshots.
- [ ] First online launch, wait for worker readiness, close and relaunch using home-screen icon.
- [ ] Enter invented test passphrase, create fixture, switch theme. Enable airplane mode (Wi-Fi off), reopen/reload, unlock and read; confirm revision, edit and create offline.
- [ ] Force-close and relaunch offline; unlock; confirm theme and encrypted fixture persistence. Wrong passphrase fails.
- [ ] Reconnect, verify no unexpected external requests; change shell cache version on test origin, verify update and offline relaunch without data loss.
- [ ] Simulate logout; reinitialize and verify empty records/outbox; test site-data removal and document data loss/recovery response. No production backup/recovery exists.
- [ ] Verify VoiceOver reading order, control labels, keyboard/focus where applicable, text zoom, contrast and Reduce Motion in all themes.
- [ ] Record actual observations, failures and screenshots without any real health data; obtain acceptance before claiming physical-device proof.

## Decisions and unresolved risk
Static shell served through Next rewrite deliberately avoids hydration and changing framework asset caching; later application integration requires separate validation. Browser local encryption is not OS-backed secure storage or E2EE, and does not defeat active same-origin script compromise. Encrypted outbox is unsent; sync and key recovery belong to Batch C/S05-S06. Browser storage eviction can cause unrecoverable loss in this prototype; no private partner cache or backend exists. Real-user G0 remains blocked. Dependency/security review not complete. S03/S04, S05/S06, S07/S08, S10 remain pending. No final scaffolding until T00-02 exit gate.
