# Drively security guidance

Use this file for security-focused work and reviews. It complements, but does not replace, permissions and hooks.

## Highest-risk boundaries

- Every school-scoped object must be authorized against the authenticated user's current membership and role. A known UUID is never authorization.
- Apply object-level checks to reads and writes, including nested routes, exports, files, dashboards, and bulk actions.
- Keep membership checks centralized in the backend HTTP-facing authorization layer; add regression tests for another school, removed staff, and downgraded roles.
- Treat web cookies and mobile Bearer tokens as separate clients. Mobile refresh rotation must persist the new refresh token after every successful refresh.
- Never expose access/refresh tokens, reset links, invitation secrets, payment secrets, personal documents, or detailed internal errors in logs or analytics.
- Validate every external payload: API requests, payment webhooks, file uploads, imported spreadsheets, deep links, and OAuth callbacks.
- Payment entitlements must be derived from trusted server-side state, not client fields.
- Seed and demo commands reset records and have no dry run. Against the local development database they are allowed without asking; against a production or unidentified database they require explicit human approval. Confirm which one you are pointed at before running either.

## Review questions

1. Can a user reach another school's data by changing an identifier?
2. Is the permission enforced server-side for every HTTP method?
3. Does the serializer accept fields the user should not control?
4. Could a response or error leak PII, tokens, internal IDs, or payment details?
5. Are race conditions relevant for lessons, availability, refunds, or enrollment capacity?
6. Does the mobile client store secrets only in secure storage and handle logout/refresh failure safely?
7. Are new files, commands, hooks, MCPs, or dependencies pinned and auditable?
