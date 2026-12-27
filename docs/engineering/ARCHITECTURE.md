# Architecture (PWA direction; technical candidates pending T00-02)
Installable Next.js/React PWA → authenticated HTTPS API → Neon PostgreSQL via Drizzle. Encrypted IndexedDB owner outbox → sync API → transactional updates. Pure TypeScript prediction package. No health data in push payloads, URLs, logs or service-worker caches.

## Boundaries
- web: responsive navigation, consent UI, manifest, app-shell service worker, encrypted offline owner cache.
- api: authentication, validation, authorization, sync, export/deletion orchestration.
- database: migrations, restricted runtime role, row-level security (RLS), transaction helpers.
- prediction-engine: versioned pure functions, no network or identifiers.
- security: encryption interfaces and redaction; validation/shared-types: contracts; ui: accessible theme tokens.
- Private invite-only registration, separate accounts, explicit category-level consent; no persistent offline partner health cache.

## Data flow
Authenticate → validate → begin transaction → set verified actor context locally → enforce RLS and explicit authorization → commit → minimal projection. Never trust client owner IDs. Pool connections must not retain actor context. Runtime role cannot bypass RLS or own tables. Partner reads use explicit projections, not raw health tables.

## Sync and encryption
Client UUID and mutation ID, base revision, 409 on stale edits, actor-scoped idempotency, tombstones and opaque owner-scoped cursors. Encrypt local records with authenticated encryption and unique nonces; validate key storage, logout and recovery. Browser encryption does not protect against active same-origin script compromise. Cloud encryption and key separation require threat-model approval; do not claim end-to-end encryption. On revoke clear shared cache at next connection; no guarantee of recalling screenshots. Service worker caches public shell only; authenticated responses no-store.

## Environments
Separate dev/staging/prod databases and keys, synthetic fixtures outside production. CI lint/types/tests/migration dry run/secret scanning. Manual gated deploy, forward-compatible migrations. Validate Safari install, offline persistence/eviction, authentication, encryption, free-tier limits and integration limitations in T00-02. Native Apple Health access is not assumed; investigate import or companion later.
