# Architecture (proposed)
Mobile Expo development build → authenticated HTTPS API (Next.js) → Neon PostgreSQL via Drizzle. Mobile encrypted SQLite outbox → sync API → transactional record updates. Prediction package is pure TypeScript with deterministic inputs; API recomputes after accepted mutations. No health data in push payloads, URLs or logs.

## Boundaries
- mobile: navigation, local cache, consent UI, secure key storage.
- api: authentication, validation, authorization, sync, export/deletion orchestration.
- database: migrations, restricted runtime role, row-level security (RLS), transaction helpers.
- prediction-engine: versioned pure functions, no network or identifiers.
- security: encryption interfaces and redaction; validation/shared-types: contracts; ui: accessible components.

## Data flow
Authenticate → validate payload → begin transaction → set verified actor context locally → enforce RLS and explicit service authorization → commit → return minimal projection. Never trust owner IDs from clients. Pool connections must not retain actor context. Runtime role cannot bypass RLS or own tables. Partner reads use explicit projection endpoints, not raw health tables.

## Sync
Client-generated UUID and mutation ID; base revision; server rejects stale edits with 409 and current authorized version. Idempotency keys scoped to actor. Tombstones prevent resurrection. Server cursor is opaque and scoped to owner. On revoke clear shared cache at next connection; initial partner mode avoids persistent offline shared health cache. No guarantee of recalling screenshots.

## Environments
Separate dev/staging/prod databases and keys. Synthetic fixtures only outside production. CI checks lint, types, tests, migration dry run and secret scanning. Deploy manually after gate; rollback application version and use forward-compatible migrations. Validate Expo native SQLite encryption, authentication/session handling and free-tier limits in T00-02.
