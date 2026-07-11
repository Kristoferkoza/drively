---
name: drively-school-permissions
description: Use whenever a feature reads or mutates school, staff, student, lesson, course, vehicle, exam, finance, document, availability, or dashboard data. Ensures tenant isolation and role/object-level authorization are designed and tested.
allowed-tools: Read, Grep, Glob, Agent(drively-security-reviewer)
---
# Drively school permissions

Create a permission matrix before editing:
- actor roles and membership states;
- school ownership/scope of the target object;
- allowed read and mutation operations;
- expected HTTP result for unauthenticated, non-member, wrong school, inactive/removed member, and insufficient role cases;
- UI visibility versus server-side enforcement.

Requirements:
- Server-side checks are authoritative; hidden UI is not authorization.
- Resolve nested object scope through the school relationship, not only a user-supplied school id.
- Reuse the established membership helpers and permission classes.
- Test cross-school identifiers and role downgrade/removal regressions.
- Check list/queryset filtering as well as detail and mutation endpoints.
- For sensitive changes, run `drively-security-reviewer` before PR creation.

Consult `docs/development/permissions.md` and the relevant feature document only when needed.
