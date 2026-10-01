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

## Where a green suite proves nothing

- Row-level security filters silently: a query on a policy table before the
  school scope exists (a join request, an invite accept, "does this user
  already belong here") returns no rows, not an error. Wrap such a read in the
  matching hatch from `apps/common/db_scope.py` (`scope_bootstrap()`,
  `public_scope()`, `operator_scope()`) and add the caller to `ALLOWED_CALLERS`
  in `tests/schools/test_scope_escape_call_sites.py`; never loosen the policy.
- RLS is a no-op on SQLite, so the fast lane cannot see it: run the scenario on
  PostgreSQL (`podman compose run --rm backend pytest <file> -p no:cacheprovider -q`).
  And only the tables whose migrations say `ENABLE ROW LEVEL SECURITY` have a
  policy (`grep -rn "ENABLE ROW LEVEL SECURITY" apps/backend/apps/*/migrations`);
  a Postgres test over any other table proves no scope.
- The scope is set per request, so the proof is a test through the HTTP client
  (`tests/helpers/api.py`), as `tests/schools/test_data_export_under_row_level_security.py`
  does, not a selector called directly.
- `tests/conftest.py` wraps every test in `global_scope()`, so a management
  command that reads a scoped table without `global_scope()` passes the suite
  and fails in production; `authenticated_client` uses `force_authenticate`,
  which skips the authentication class, so scope declared there is invisible
  to tests. Declare scope per entry point.
- `tests/schools/test_api_school_scope.py` registers the scope helpers and the
  school-wide reads that are wide by design. Moving a query or adding an access
  helper changes it: run it in the narrow pass, not only in the full lane.

Consult `docs/development/permissions.md` and the relevant feature document only when needed.
