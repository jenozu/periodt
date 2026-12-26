# Test plan
Unit: date arithmetic, validation, prediction fixtures, grant evaluation, redaction. Integration: restricted-role RLS, API ownership, invite replay/expiry, revision conflicts, idempotency, tombstones, export/deletion. E2E: onboarding, log/edit/delete, offline restart/reconnect, pairing/revoke, screen reader and dynamic type. Physical iPhone: encrypted database, key storage, notifications, background sync. Synthetic data only.

| Gate | Evidence |
|---|---|
| G0 before real data | two-account isolation, encryption verification, export/deletion, backup restore, log redaction, privacy approval |
| G1 tracker | core flows, no duplicate sync, prediction unavailable state, 30-second log usability target |
| G3 sharing | explicit consent, expired/revoked grant denied, direct API attempts fail, no private cache |
| G4 analytics | deterministic fixtures, holdout metrics, report field selection |
| G5–8 | clinical content review, integration consent, mode-specific forecast suppression |
| G9 | independent security review, accessibility, performance and recovery |
| G10 | regulatory and clinical authorization before any contraception functionality |

Each task records test commands, results, known gaps and reviewer. No claim of passing tests until code exists and tests actually run.
