# API contract (draft)
Base /v1; authenticated JSON unless noted. Validate all bodies; derive actor from session. Error envelope: code, safe message, request_id. 401 unauthenticated, 403 forbidden, 404 absent or concealed resource, 409 revision conflict, 422 invalid, 429 rate limit. Never echo sensitive values in errors.

| Method/path | Purpose | Access |
|---|---|---|
| GET/PATCH /profile | preferences | owner |
| GET/POST /cycles | list/create | owner |
| PATCH/DELETE /cycles/:id | correct/remove | owner |
| GET/PUT /logs/:date | daily check-in | owner |
| GET /predictions | versioned ranges | owner |
| POST /sync | mutation batch | owner |
| GET /sync?cursor= | changes/tombstones | owner |
| POST /exports | selected fields/date range | owner |
| DELETE /account | verified deletion request | owner |
| POST /invitations | expiring token | owner |
| POST /invitations/accept | consume token | intended recipient |
| GET/PUT /grants | manage category grants | owner |
| DELETE /grants/:id | revoke | owner |
| GET /shared/:ownerId | minimal projection | active recipient |
| POST /support-requests | send explicit request | owner |
| PATCH /support-requests/:id | acknowledge/complete | designated recipient |
| GET /articles | reviewed content | authenticated |

Cycle create example: startDate, endDate (nullable), mutationId. Update adds baseRevision. Prediction response: type, earliestDate, latestDate, confidenceLabel, reason, algorithmVersion; null dates when unavailable. Sync batch returns per-mutation accepted/conflict/rejected, new revision and cursor. Use bounded pagination and request size limits. Partner responses never include private notes or hidden fields. OpenAPI generation is an implementation task, not completed here.
