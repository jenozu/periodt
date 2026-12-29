# Competitor traceability
Original feature mapping retained below; requirement IDs link to PRD and backlog.


| Inspiration | Standout requirements | Release |
|---|---|---|
| Flo | Personalized daily/energy insights | 4 |
| Flo | Virtual assistant, symptom checker, articles | 5 |
| Flo | Partner mode, education, support suggestions, couples quizzes | 3 |
| Flo | Anonymous mode | 9 (feasibility gate) |
| Clue | PMS predictions, long forecasts, patterns, trends, doctor reports | 4 |
| Clue | Personal notes, custom tags | 2 |
| Clue / Natural Cycles | Selective sharing | 3 |
| Clue / Ovia | Educational articles | 5 |
| Stardust | Phase visualization | 1, 7 |
| Stardust | Hormone education, lifestyle tips | 5 |
| Stardust | Daily insights | 4 |
| Stardust | Partner mode, multiple contacts, playful requests | 3 |
| Stardust | Screenshot import | 7 |
| Ovia | Daily self-care checklist | 5 |
| Ovia / Natural Cycles | Trying to conceive | 6 |
| Ovia | Pregnancy and postpartum | 6 |
| Natural Cycles | Ovulation, fertile window, personalized predictions | 1, 4, 8 |
| Natural Cycles | BBT logging and charts | 2, 4 |
| Natural Cycles | Wearables, Oura, temperature-based fertility algorithm | 8 (validation gate) |
| Natural Cycles | Regulated contraception | 10 (research only until authorized) |


## Requirement index by release
- MVP 0: R00-01, R00-02, R00-03, R00-04
- MVP 1: R01-01, R01-02, R01-03, R01-04, R01-05, R01-06
- MVP 2: R02-01, R02-02, R02-03, R02-04, R02-05
- MVP 3: R03-01, R03-02, R03-03, R03-04, R03-05
- MVP 4: R04-01, R04-02, R04-03, R04-04, R04-05, R04-06
- MVP 5: R05-01, R05-02, R05-03, R05-04
- MVP 6: R06-01, R06-02, R06-03, R06-04, R06-05
- MVP 7: R07-01, R07-02, R07-03, R07-04, R07-05
- MVP 8: R08-01, R08-02, R08-03, R08-04
- MVP 9: R09-01, R09-02, R09-03, R09-04
- MVP 10: R10-01, R10-02, R10-03, R10-04

Competitor claims inherited from prior research; not independently reverified in this package.

## T00-02 Batch A evidence (2026-12-27)
- R00-02 / S01 and S09: Next shell, manifest and themes; automated evidence passed, physical iPhone pending.
- R00-03, R01-06 / S02: synthetic encrypted IndexedDB records/outbox and offline persistence; not production key management or sync.
- R07-01 / S09: three prototype themes, contrast and reduced motion checks; full customization remains pending.
See [Batch A evidence](../planning/T00-02-BATCH-A.md). No requirement marked implemented or removed.

## T00-02 Batch B evidence (2026-12-29)
- R00-02, R00-03 / S03-S04: isolated Better Auth and Drizzle/PostgreSQL spike; invite-only enrollment, separate identities, session rejection, actual restricted-role RLS and pooled actor test passed locally; hosted Neon and real browser acceptance pending.
- R00-04 / S03-S04: synthetic negative authorization tests, no production credentials; threat, retention/deletion and recovery gates not closed.
- R03-01, R03-02, R03-05 / S03-S04: synthetic separate partner enrollment, pairing, category-specific deny-default projections, expiry and revocation; no real consent, dashboard, notifications or production sharing enabled. Private records excluded; complete feature implementations remain pending.
See [Batch B evidence](../planning/T00-02-BATCH-B.md). No requirement marked implemented or removed.
