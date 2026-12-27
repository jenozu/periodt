# Periodt Batch A — isolated feasibility lab

Synthetic fixtures only. Not a production app, authentication system, healthcare tool or sync service. No external service is used by the running lab.

## Run locally
Node 24 was used for the spike. From this directory:
```sh
npm ci
npm test
NEXT_TELEMETRY_DISABLED=1 npm run build
npm start
```
Open http://127.0.0.1:4173/ on the same machine. Loopback is a browser secure-context exception; physical devices require a trusted HTTPS origin. Do not expose the lab to real users or enter real health information. The Next.js rewrite serves a static, zero-hydration shell; no final app scaffold or backend is included.

For browser tests, install Chromium through Playwright (`npx playwright install chromium`) and, while the server runs, execute `npm run test:browser`. An existing compatible Chrome executable can instead be supplied via `CHROMIUM_PATH`. Playwright tests require access to the same loopback network namespace.

## Controls
Use an invented passphrase at least 12 characters long. Save/edit only fixed synthetic records, lock/reload then unlock to inspect. Choose Rose, Midnight or Sage. Simulated logout clears all three IndexedDB stores. It is not account logout: no accounts exist. A forgotten passphrase or browser storage deletion loses the local fixture; no backup or cloud restore exists yet.

## Technical boundaries
- Manifest, local PNG icons, static-shell-only service worker, cache versioning and restrictive CSP. Bump service-worker cache version when shell assets change.
- AES-256-GCM with fresh random 96-bit IV per encrypted envelope, authenticated record ID/version namespace, PBKDF2-SHA-256 (600,000 iterations, random 16-byte salt). Nonextractable derived key lives only in memory; passphrase not persisted. The synthetic verifier detects wrong keys. Salt, IDs and ciphertext metadata are visible; passphrases may be guessed offline. Production key lifecycle, memory clearing guarantees, XSS resistance, recovery and deletion require S06/G0 review.
- Atomic record/outbox writes in IndexedDB; no cloud transmission. Nonce uniqueness is probabilistic, not guaranteed; production volume/rotation policy TBD. Session salt check blocks stale writes following purge/reinit. Clearing the stores is logical deletion, not guaranteed forensic erasure.
- Theme localStorage contains one allowlisted theme name only. Browser eviction, iOS standalone lifecycle, physical accessibility and installed update behavior require device acceptance.
- No personal data, no analytics, no third-party frontend scripts, no paid services. Do not deploy or merge until instructed.

See [evidence and manual iPhone acceptance](../../docs/planning/T00-02-BATCH-A.md).
