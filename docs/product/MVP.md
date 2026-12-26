# Period Tracking App — MVP & Master Roadmap

**Version:** 1.0 | **Status:** Proposed | **Date:** December 26, 2026

## 1. Product definition
A private, mobile-first menstrual health tracker for an initial two-person household. Combine cycle awareness, personal analytics, reproductive education and consent-based partner support. No advertising or paywalls for the initial users. The cycle owner controls her data; the partner is an invited, restricted viewer, not an administrator.

## 2. Scope and release strategy
MVP 0–1 constitute the first usable release. MVP 2–3 constitute the first couples-focused release. MVP 4–9 are incremental product expansions, not prerequisites to the first launch. MVP 10 is a gated research backlog. All requirements below are proposed, not implemented.

## 3. Master development checklist
### MVP 0 — Foundation
- [ ] PRD, repository, README, architecture decisions, issue backlog and release plan
- [ ] TypeScript project, design tokens, accessibility baseline, CI/CD and isolated environments
- [ ] Authentication, role model, database migrations, encryption/key management, consent architecture
- [ ] Threat model, retention policy, synthetic fixtures and automated test framework

### MVP 1 — Core tracking
- [ ] Onboarding: goals, optional history, cycle length and reminder preferences
- [ ] Today dashboard, cycle wheel, calendar and quick daily check-in
- [ ] Log/edit/delete period start/end, flow and spotting; distinguish observed from predicted dates
- [ ] Cycle and period averages, history, irregular cycles and manual corrections
- [ ] Next-period date range, estimated phases, ovulation and fertile window with uncertainty labels
- [ ] Discreet configurable reminders; encrypted offline logging

### MVP 2 — Advanced tracking
- [ ] Extensible symptom catalog targeting 250+ selectable options, subject to usability and clinical review
- [ ] Pain severity, cramps, headaches, bloating, skin, breast tenderness, mood, energy, stress, sleep
- [ ] Food cravings, nutrition, hydration, exercise, libido, sexual activity, cervical mucus and discharge
- [ ] Medication, supplements, basal body temperature (BBT), ovulation and pregnancy tests
- [ ] Unlimited custom tags, private notes/journal and configurable tracking categories

### MVP 3 — Couples experience
- [ ] Separate partner accounts, expiring invitation, explicit pairing and revocation
- [ ] Partner dashboard, shared calendar, opt-in notifications and category-level sharing controls
- [ ] Partner education, support suggestions, playful support requests and couples quizzes
- [ ] Shared checklist, comfort preferences, favourite snacks, supplies inventory and activity planning
- [ ] Multiple trusted contacts with independent permissions; journal and sexual data private by default

### MVP 4 — Analytics and prediction
- [ ] Adaptive period, PMS, ovulation and fertile-window estimates; uncertainty and insufficient-data states
- [ ] Personalized symptom patterns, daily insights, energy trends and historical comparisons
- [ ] Long-range forecasts up to 12 months, with widening uncertainty; no guaranteed dates
- [ ] Temperature charts, unreliable-measurement exclusions and irregularity flags
- [ ] Estimated hormone-phase visualization (not measured hormone concentrations)
- [ ] Doctor-friendly PDF/CSV reports with selected dates and fields

### MVP 5 — Education and assistant
- [ ] Clinically reviewed menstrual/reproductive articles, phase education and partner resources
- [ ] Daily self-care checklist, well-being dashboard and personalized lifestyle guidance
- [ ] Virtual health assistant and symptom guidance tool with citations, uncertainty and escalation
- [ ] Red-flag guidance; no diagnosis, medication prescribing or unsupported hormone claims

### MVP 6 — Reproductive life stages
- [ ] Trying-to-conceive mode, fertility indicators and ovulation test logging/interpretation
- [ ] Temperature-assisted fertility estimates; no contraceptive safety claims
- [ ] Pregnancy mode, estimated due date, weekly fetal development and milestones
- [ ] Postpartum and perimenopause modes, relevant symptoms and educational content
- [ ] Mode switching without loss of history; suppress inappropriate cycle forecasts

### MVP 7 — Personalization and imports
- [ ] Themes, colors, icons, animated wheel, phase illustrations and dashboard customization
- [ ] Widgets, biometric lock, discreet notifications and playful partner messages
- [ ] Optional lunar visualization and personality archetypes, explicitly entertainment only
- [ ] Optional astrology/tarot entertainment, separated from health guidance
- [ ] Screenshot import with user confirmation and prompt image deletion; CSV import/export

### MVP 8 — Wearables
- [ ] Apple Health and Apple Watch integration; Oura Ring and additional adapters
- [ ] Consent-based temperature, sleep, activity and resting heart rate imports
- [ ] Unit normalization, provenance, deduplication, data quality and anomaly filtering
- [ ] Biometric-assisted ovulation research and validation before user-facing estimates

### MVP 9 — Privacy and reliability
- [ ] Account-free local-only mode; anonymous cloud architecture feasibility and independent review
- [ ] Encrypted backup/recovery and cross-device sync, where compatible with privacy mode
- [ ] Data export/deletion, access history, penetration tests, accessibility and performance tests
- [ ] Private beta acceptance; no claim of anonymity until architecture and metadata are verified

### MVP 10 — Gated research
- [ ] Regulated contraception feasibility, clinical validation and applicable regulatory authorization
- [ ] Independent clinical and security review; no safe/unsafe sex indicators before authorization
- [ ] Optional moderated community (requires abuse reporting, moderation and privacy controls)
- [ ] Optional advanced pregnancy visualization; public launch readiness review

## 4. First-release functional requirements
| ID | Requirement | Acceptance criterion |
|---|---|---|
| FR-01 | Onboarding | User can skip unknown history and change preferences later. |
| FR-02 | Period records | Create, edit and delete dates; history and predictions recalculate consistently. |
| FR-03 | Calendar | Observed, predicted and missing data are visually distinct. |
| FR-04 | Prediction | Insufficient history shows an explicit low-confidence or unavailable state; ranges never imply contraception. |
| FR-05 | Daily log | User can record or revise a check-in without duplicate entries. |
| FR-06 | Offline | Entries persist after restart; reconnect sync is idempotent and resolves conflicts visibly. |
| FR-07 | Privacy | No other account can access private records; export and deletion are available before real data collection. |
| FR-08 | Reminders | User controls timing and can hide sensitive lock-screen content. |
| FR-09 | Partner (release 3) | Invitee sees only explicitly granted categories; revocation blocks subsequent server reads and clears cached shared data on reconnect. |
| FR-10 | Reports (release 4) | Export contains only user-selected dates and fields, labeled observations vs estimates. |

## 5. Prediction approach
Start with a transparent rule-based estimator using recent completed cycles and robust central tendency/variability. Exclude incomplete or explicitly invalid records; never silently discard irregular cycles. Show wider ranges with variable or sparse history; avoid ovulation estimates when data are inadequate. Recalculate on edits. Store algorithm version and input provenance. Evaluate on synthetic and consented retrospective data using absolute period-date error and interval coverage; set validated thresholds before claiming accuracy. Calendar estimates cannot establish ovulation or safe days for unprotected sex. Temperature changes can support retrospective inference but do not guarantee prospective fertility status.

## 6. Proposed architecture
- Client: React Native / Expo, TypeScript; iOS-first assumption, Android-compatible where practical.
- Backend: Next.js API on Vercel; Neon PostgreSQL with Drizzle; authentication provider to be validated (Better Auth candidate).
- Local: encrypted SQLite with keys protected by platform secure storage; confirm native build compatibility.
- Access: server-side authorization and database row-level policies; separate identity and health records; encryption in transit and at rest, with client-side encryption for private fields where feasible.
- Notifications: Expo or native notifications with generic payloads; no sensitive content in telemetry, crash logs or analytics.
- Integrations: native HealthKit permissions; Oura API availability and terms to be verified. No external AI receives health data without separate informed consent.

### Core entities
User, HealthProfile, CycleRecord, DailyLog, SymptomDefinition, SymptomEntry, CustomTag, JournalEntry, Measurement, Prediction, SharingGrant, PartnerInvitation, SupportRequest, Reminder, ConsentEvent, ImportJob, ExportJob, DeviceSyncState, EducationArticle. Every health record has owner, timestamps and provenance; sharing grants specify recipient, allowed fields, expiry and revocation.

## 7. Security and medical release gates
Before real data: test cross-account access, invitation replay, revocation, backup restore, deletion, log redaction and offline device security. Use least privilege and no developer browsing of private records. Explain that previously viewed or copied shared data cannot be recalled. Document backup retention and deletion timing. Account-free local mode and linked partner sync are different privacy models; do not promise both simultaneously. Before public release, assess applicable Canadian privacy law and medical-device rules with qualified professionals. Clinical content and symptom escalation require review; emergency symptoms should direct users to appropriate care. No medical diagnosis or contraceptive claims in the ordinary product.

## 8. Success metrics and definition of done
Initial targets (proposed): daily log in under 30 seconds in usability tests; zero unauthorized access in automated permission tests; zero duplicate records in sync replay tests; successful export/deletion and backup recovery tests; accessible calendar with text alternatives to color. Track prediction error and interval coverage without claiming clinical accuracy. Each release requires passing tests, documented migrations, rollback plan, updated README and owner acceptance. Obtain the cycle owner's feedback before enabling sharing.

## 9. Competitor standout traceability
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

## 10. Decisions awaiting owner approval
App name, visual identity, girlfriend's preferred tracking categories, device platform, local-only versus synced account, partner sharing defaults, hosting budget, distribution method and whether reproductive life-stage modes are wanted. No real health data should be collected until the owner approves the privacy design.

## 11. Reference links
- Flo anonymous mode: https://flo.health/anonymous-mode
- Flo partner and free features: https://help.flo.health/hc/en-us/articles/4411293934740-What-s-included-in-the-free-version
- Clue customization: https://support.helloclue.com/hc/en-us/articles/36736932239901-How-can-I-customize-Clue-to-fit-my-unique-needs
- Clue Plus: https://support.helloclue.com/hc/en-us/articles/15007279508637-What-s-included-in-Clue-Plus
- Stardust features: https://stardust.app/app-features
- Ovia modes and checklist: https://www.oviahealth.com/ovia-app/
- Natural Cycles: https://www.naturalcycles.com/ (competitor reference; detailed algorithm and regulatory claims require further verification)

The competitor mapping is based on the preceding comparison and selected official documentation, not a full hands-on audit. Feature targets are original product requirements, not claims of clinical equivalence.
