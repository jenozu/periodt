# T00-02 Batch B — isolated authentication and database feasibility

Synthetic fixtures only. Not a deployable application. Batch A is unchanged.
Run on an unprivileged machine with Node 24 and npm:

```sh
npm ci
npm test
npm audit --omit=dev
```

Tests start a temporary **real PostgreSQL 18.3** cluster using embedded-postgres (dev-only packaged binaries), on a randomly selected loopback TCP port, initialize UTF8, generate ephemeral passwords and an auth secret, migrate and connect with three different restricted LOGIN roles. The cluster is stopped and deleted in finally. No external database URL is read. A non-root OS user and working local TCP/process execution are required. Do not run migration.sql against an existing or production database; it creates fixed role/schema names and is intended for a fresh disposable database.

## Trust boundaries

- Normal Better Auth instance disables signup and exposes only exact sign-in, sign-out, and safe session routes. Invitation enrollment is the sole route to the separate transaction-bound sign-up instance. Bootstrap owner invitations are issued only by the fixture administrator (no public bootstrap route); authenticated owners can issue only partner invitations. Tokens have 256 random bits; only SHA-256 digests persist. Email and role are bound to invitation; the row is locked, signup/profile/pairing/consumption commit together, expiry rechecked before commit. Revocation is terminal at the runtime interface.
- No OAuth, public enrollment, reset or email delivery. Tests use reserved .invalid addresses and invented markers; token possession represents intended delivery in the prototype only. Production email ownership and delivery controls require review. Owner-issued invite acceptance pairs accounts but does not share any category.
- Secure, HttpOnly, host-only SameSite=Strict cookies; one-hour absolute sessions, no cookie cache. Exact Origin and JSON-only mutation check, with cross-site fetch metadata rejection. API outputs no-store, no session token in JSON; raw auth endpoints are not exposed. Process-local rate limits are a spike only, not adequate distributed abuse protection. No web server, real HTTPS or browser traffic in this test harness.
- The migration owner creates tables and NOLOGIN group roles. Tests enable LOGIN on those roles with random temporary passwords. Auth role reads credentials and manages sessions but cannot enroll or access records. Enrollment role cannot read private/projection records. Data role cannot access identity_auth; RLS is enabled and forced on all six periodt tables. It cannot mutate role/profile membership or bypass RLS. The server derives actor from verified session, sets transaction-local context via a parameterized query and executes Drizzle/node-postgres statements inside that transaction. A compromised app or arbitrary SQL execution with the data credential can set that context; this is not RLS protection against server compromise. Never expose a SQL interface or database credentials to clients.
- Separate private records from explicitly materialized minimal calendar/support projections. Partner reads require active pairing AND matching unexpired, unrevoked category grant; private records never partner-readable. Partner writes denied. Grant and pairing revocation are terminal in this limited prototype; regrant/re-pair lifecycle, audit events, full data model, encryption and key management are later tasks. Revocation blocks subsequent reads, cannot recall content already returned or in-flight responses.
- Drizzle schema definitions cover the four Better Auth tables and three queried data tables; SQL migration is authoritative for constraints, all role privileges and RLS. PostgreSQL semantics verified locally; Neon-specific direct/pooled connection, TLS, role grants and serverless adapter integration are untested. No Neon resources requested or created.

## Evidence and limitations

See [Batch B evidence](../../docs/planning/T00-02-BATCH-B.md). Before any real use: owner approval, privacy and threat review, G0, browser/TLS acceptance, real Neon runtime-role/pool validation with explicit approval, secure enrollment delivery, distributed rate limiting, complete logging review, key management, retention/recovery/deletion and sync. No claim of E2EE or production readiness.
