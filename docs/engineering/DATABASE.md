# Logical database schema
Proposed PostgreSQL model; not executable migration. UUID primary keys unless specified. Owner-scoped rows include owner_id, created_at, updated_at, revision, deleted_at where syncable. Dates are local calendar DATE; instants UTC timestamptz. Store IANA timezone separately. Sensitive payloads encrypted where compatible with queries; key version stored alongside ciphertext.

| Table | Key fields / relationships | Constraints |
|---|---|---|
| users | id, auth_subject | unique auth subject |
| health_profiles | owner_id, timezone, mode, preferences | one per owner |
| cycle_records | owner_id, start_date, end_date, provenance | end >= start; overlapping records rejected or explicitly reconciled |
| daily_logs | owner_id, local_date, encrypted_payload | unique owner/date |
| symptom_definitions | id, category, label, value_type, version | reviewed catalog |
| symptom_entries | daily_log_id, owner_id, definition_id, value | owner-consistent FK |
| custom_tags | owner_id, label_ciphertext | owner scoped |
| journal_entries | owner_id, local_date, ciphertext, key_version | never partner-readable by default |
| measurements | owner_id, type, value, unit, measured_at, source, external_id, excluded | dedupe source/external_id per owner |
| predictions | owner_id, type, range_start, range_end, algorithm_version, input_revision | derived, invalidate on edits |
| sharing_grants | owner_id, recipient_id, category, expires_at, revoked_at | deny default; no self grant |
| partner_invitations | owner_id, token_hash, expires_at, consumed_at | single use |
| support_requests | owner_id, recipient_id, message, status | recipient scoped |
| consent_events | actor_id, owner_id, action, category, timestamp | append-only minimal metadata |
| reminders | owner_id, schedule, generic_message, enabled | opt-in |
| import_jobs / export_jobs | owner_id, status, expiry | temporary files deleted |
| sync_mutations | actor_id, mutation_id, result_revision | unique actor/mutation |
| device_sync_state | owner_id, device_id, cursor | revoke device sessions |
| education_articles | slug, version, source, reviewer, review_date | published only after review |
| comfort_preferences / supply_items | owner_id, payload | private unless granted |
| quiz_responses / checklist_items | owner_id, recipient_id, payload | explicit sharing |

## Migration order
Identity → profiles → cycle/log tables → sync → consent/grants → export/deletion → later feature tables. Composite foreign keys prevent cross-owner child references. Index owner/date, recipient/active grant, mutation IDs. RLS deny-by-default on every health table; test with actual restricted runtime role. No production seed health records. Define retention and backup expiry before production. Schema implementation requires reviewed migrations and generated types.
