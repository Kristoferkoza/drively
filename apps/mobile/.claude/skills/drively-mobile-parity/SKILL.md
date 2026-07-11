---
name: drively-mobile-parity
description: Use when adding or porting a Drively feature to Expo mobile. Compares authoritative backend and established web behavior, then designs a mobile-native flow without copying desktop UI one-to-one.
allowed-tools: Read, Grep, Glob, Agent(drively-scout), Agent(drively-planner)
---
# Drively mobile parity

Build a parity matrix before implementation:
- user goal and role;
- authoritative backend rules and permissions;
- established web behavior and edge cases;
- API endpoints, schemas and mutation effects;
- mobile navigation, screen hierarchy and interaction model;
- loading, empty, error, forbidden, offline-adjacent and refresh states;
- device constraints: keyboard, safe area, touch target, back behavior, deep links and accessibility;
- tests and documentation.

Rules:
- Match business capability and outcomes, not desktop layout.
- Reuse the REST contract; do not scrape or reproduce web server actions.
- Keep Bearer-token and refresh-rotation behavior intact.
- Validate responses with Zod and use React Query for server state.
- Do not introduce a shared library merely to remove small superficial duplication.
- Escalate missing native API support or unclear product behavior instead of inventing it.

Read `references/parity-template.md` when preparing a full port plan.
