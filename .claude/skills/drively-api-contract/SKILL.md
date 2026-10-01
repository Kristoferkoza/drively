---
name: drively-api-contract
description: Use for any change to a Django/DRF endpoint, serializer, response shape, error, query parameter, permission, or client schema consumed by Drively web or mobile. Prevents silent backend-web-mobile contract drift.
allowed-tools: Read, Grep, Glob, Agent(drively-scout), Agent(drively-planner)
---
# Drively API contract

Before implementation, build an impact map:
- route and HTTP methods;
- request validation and error shape;
- authentication and school/object authorization;
- response serializer and nullable/optional semantics;
- web fetchers, actions, Zod schemas, types and UI states;
- mobile fetchers, Zod schemas, React Query keys and UI states;
- API and permission tests;
- documentation in `docs/development/api.md` or the relevant feature document.

Rules:
- Do not change a serializer field or status code without checking every consumer.
- A new value returned by a shared backend function is a contract change too:
  `git grep` its callers and the API field name (both spellings, `due_level`
  and `dueLevel`) in `apps/web` and `apps/mobile`. A strict `z.enum` in a client
  rejects the whole payload; a value one consumer needs is decided in that
  consumer, and the shared function keeps its contract.
- Validate backend responses at each frontend feature boundary.
- Prefer additive compatibility when a stacked rollout spans multiple PRs.
- For breaking changes, define the safe sequence: backend compatibility first, consumers second, cleanup last.
- Add tests for success, validation errors, unauthenticated access, wrong school, and insufficient role where applicable.

Finish with a contract summary and exact verification commands. See `references/checklist.md` for the detailed review matrix.
