# Product requirements document
Version 1.0 | Proposed | 2026-12-26

## Problem and audience
The cycle owner needs fast, private tracking and understandable estimates; an invited partner needs actionable support requests without unrestricted health access. Initial audience: two consenting adults. No ads, monetization or public community in the initial release.

## Goals and non-goals
Log a day in under 30 seconds in a usability test; provide editable history, uncertainty-aware forecasts and explicit sharing. No diagnosis, contraception, measured hormone claims or inferred emotional state. No partner surveillance. No real data in development.

## Personas and permissions
Owner controls all records and grants. Recipient sees only active granted projections and explicitly shared requests. Developer has no application-level health browsing role. Support staff cannot impersonate users. Local-only mode is distinct from synced mode.

## Release scope
MVP 0–1: private tracker; 2–3: advanced logging and couples release; 4–9: expansion; 10: research only. The original roadmap remains authoritative for feature breadth. Basic export, deletion and access isolation move into MVP 0 before real data.

## Requirements register
- **R00-01 (MVP 0):** PRD, repository, README, architecture decisions, issue backlog and release plan
- **R00-02 (MVP 0):** TypeScript project, design tokens, accessibility baseline, CI/CD and isolated environments
- **R00-03 (MVP 0):** Authentication, role model, database migrations, encryption/key management, consent architecture
- **R00-04 (MVP 0):** Threat model, retention policy, synthetic fixtures and automated test framework
- **R01-01 (MVP 1):** Onboarding: goals, optional history, cycle length and reminder preferences
- **R01-02 (MVP 1):** Today dashboard, cycle wheel, calendar and quick daily check-in
- **R01-03 (MVP 1):** Log/edit/delete period start/end, flow and spotting; distinguish observed from predicted dates
- **R01-04 (MVP 1):** Cycle and period averages, history, irregular cycles and manual corrections
- **R01-05 (MVP 1):** Next-period date range, estimated phases, ovulation and fertile window with uncertainty labels
- **R01-06 (MVP 1):** Discreet configurable reminders; encrypted offline logging
- **R02-01 (MVP 2):** Extensible symptom catalog targeting 250+ selectable options, subject to usability and clinical review
- **R02-02 (MVP 2):** Pain severity, cramps, headaches, bloating, skin, breast tenderness, mood, energy, stress, sleep
- **R02-03 (MVP 2):** Food cravings, nutrition, hydration, exercise, libido, sexual activity, cervical mucus and discharge
- **R02-04 (MVP 2):** Medication, supplements, basal body temperature (BBT), ovulation and pregnancy tests
- **R02-05 (MVP 2):** Unlimited custom tags, private notes/journal and configurable tracking categories
- **R03-01 (MVP 3):** Separate partner accounts, expiring invitation, explicit pairing and revocation
- **R03-02 (MVP 3):** Partner dashboard, shared calendar, opt-in notifications and category-level sharing controls
- **R03-03 (MVP 3):** Partner education, support suggestions, playful support requests and couples quizzes
- **R03-04 (MVP 3):** Shared checklist, comfort preferences, favourite snacks, supplies inventory and activity planning
- **R03-05 (MVP 3):** Multiple trusted contacts with independent permissions; journal and sexual data private by default
- **R04-01 (MVP 4):** Adaptive period, PMS, ovulation and fertile-window estimates; uncertainty and insufficient-data states
- **R04-02 (MVP 4):** Personalized symptom patterns, daily insights, energy trends and historical comparisons
- **R04-03 (MVP 4):** Long-range forecasts up to 12 months, with widening uncertainty; no guaranteed dates
- **R04-04 (MVP 4):** Temperature charts, unreliable-measurement exclusions and irregularity flags
- **R04-05 (MVP 4):** Estimated hormone-phase visualization (not measured hormone concentrations)
- **R04-06 (MVP 4):** Doctor-friendly PDF/CSV reports with selected dates and fields
- **R05-01 (MVP 5):** Clinically reviewed menstrual/reproductive articles, phase education and partner resources
- **R05-02 (MVP 5):** Daily self-care checklist, well-being dashboard and personalized lifestyle guidance
- **R05-03 (MVP 5):** Virtual health assistant and symptom guidance tool with citations, uncertainty and escalation
- **R05-04 (MVP 5):** Red-flag guidance; no diagnosis, medication prescribing or unsupported hormone claims
- **R06-01 (MVP 6):** Trying-to-conceive mode, fertility indicators and ovulation test logging/interpretation
- **R06-02 (MVP 6):** Temperature-assisted fertility estimates; no contraceptive safety claims
- **R06-03 (MVP 6):** Pregnancy mode, estimated due date, weekly fetal development and milestones
- **R06-04 (MVP 6):** Postpartum and perimenopause modes, relevant symptoms and educational content
- **R06-05 (MVP 6):** Mode switching without loss of history; suppress inappropriate cycle forecasts
- **R07-01 (MVP 7):** Themes, colors, icons, animated wheel, phase illustrations and dashboard customization
- **R07-02 (MVP 7):** Widgets, biometric lock, discreet notifications and playful partner messages
- **R07-03 (MVP 7):** Optional lunar visualization and personality archetypes, explicitly entertainment only
- **R07-04 (MVP 7):** Optional astrology/tarot entertainment, separated from health guidance
- **R07-05 (MVP 7):** Screenshot import with user confirmation and prompt image deletion; CSV import/export
- **R08-01 (MVP 8):** Apple Health and Apple Watch integration; Oura Ring and additional adapters
- **R08-02 (MVP 8):** Consent-based temperature, sleep, activity and resting heart rate imports
- **R08-03 (MVP 8):** Unit normalization, provenance, deduplication, data quality and anomaly filtering
- **R08-04 (MVP 8):** Biometric-assisted ovulation research and validation before user-facing estimates
- **R09-01 (MVP 9):** Account-free local-only mode; anonymous cloud architecture feasibility and independent review
- **R09-02 (MVP 9):** Encrypted backup/recovery and cross-device sync, where compatible with privacy mode
- **R09-03 (MVP 9):** Data export/deletion, access history, penetration tests, accessibility and performance tests
- **R09-04 (MVP 9):** Private beta acceptance; no claim of anonymity until architecture and metadata are verified
- **R10-01 (MVP 10):** Regulated contraception feasibility, clinical validation and applicable regulatory authorization
- **R10-02 (MVP 10):** Independent clinical and security review; no safe/unsafe sex indicators before authorization
- **R10-03 (MVP 10):** Optional moderated community (requires abuse reporting, moderation and privacy controls)
- **R10-04 (MVP 10):** Optional advanced pregnancy visualization; public launch readiness review

## Acceptance and measurement
Owner can skip onboarding history; log, edit and delete a period; distinguish observed and estimated dates; see unavailable forecasts with insufficient history. Offline replay produces no duplicate records. Partner cannot access ungranted categories even by direct API calls. Export/deletion tested before real data. Track prediction error and interval coverage on synthetic and explicitly consented retrospective data; no accuracy claims until validated. No third-party analytics on health screens.

## Release gates
Every release: tests, migration and rollback plan, accessibility review, owner acceptance and traceability update. Clinical content requires qualified review. Regulated features require independent validation and applicable authorization. See testing and backlog for executable gates.
