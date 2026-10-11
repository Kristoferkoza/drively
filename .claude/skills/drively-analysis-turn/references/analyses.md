# How each analysis runs

One section per analysis: what it reads, its cursor, its order, and what counts
as a finding. Kind and prefix of the row are named in each.

## loop-review

The only review the delivery loop's merges get. Kind `usterka`, prefix `QA`.

List, one plain call:

```bash
gh pr list --state merged --base main --limit 300 --json number,headRefName,title,mergedAt,files
```

Keep PRs with `mergedAt` later than `reviewedMergedAt` (with no cursor, every
PR listed) whose head starts with `claude/` and not `claude/analysis-`, oldest
`mergedAt` first. Use the merge time, not the PR number: PRs merge out of
number order. A PR is **risky** when a file it touches is under
`apps/backend/apps/` outside `tests/` and `demo_seed/`, is a migration, or is
under `apps/web/src/server/` or a web `actions` directory. A PR touching only
copy, styles, docs or tests is not.

Review the oldest eight risky PRs, one `drively-reviewer` each (`model: sonnet`,
all in one message) on `gh pr diff <N>`: correctness, a changed contract, a
missing test for new logic, a rule the backend decides recomputed in a client.
A PR with a migration is also checked for reversibility, a NOT NULL column added
to an existing table without a default, and a data migration that both the demo
seed and existing rows survive. Set `reviewedMergedAt` to the `mergedAt` of the
last PR reviewed, so the non-risky PRs before it count as passed. Report how
many risky PRs remain.

## isolation

Kind `izolacja` (or `usterka` for a defect that is not about scope), prefix `QA`.

Modules are `git ls-files "apps/backend/apps/*/api/*.py"` without `__init__.py`,
named by the path after `apps/backend/apps/`. Order, `isolationCursor` the last
one reviewed, wrapping at the end:

1. `schools/api/` pilot core, in this order: `lessons`, `lesson_slots`,
   `my_course_lessons`, `lesson_documentation`,
   `lesson_documentation_amendments`, `students`, `student_instructors`,
   `student_contract`, `installments`, `practice_hours`, `courses`,
   `course_closure`, `exams`, `internal_exam_sheet`, `documents`,
   `document_snapshots`, `document_bulk_export`, `completion_certificates`,
   `completion_package`, `training_register`, `staff`, `staff_membership`,
   `memberships`, `availability`, `calendar`, `user_calendar`, `operations`,
   `office_tasks`, `finances`, `instructor_settlements`, `pricing`,
   `services`, `service_orders`, `settings`, `branches`, `vehicles`,
   `dashboard`, `analytics`, `theory`, `theory_practice`, `theory_schedule`,
   `student_theory_access`, `course_chat`, `announcements`,
   `message_templates`, `authority_report`, `join_requests`.
2. Every other `schools/api/` module, in byte order (`LC_ALL=C sort`).
3. `users/api/`, `theory/api/`, then `payments/api/access.py`,
   `payments/api/billing.py`, `payments/api/checkouts.py`,
   `payments/api/webhooks.py`.
4. The rest in byte order: the other `payments/api/`, `driver_zone/api/`,
   `licensing/api/`, `common/api/`.

One `drively-security-reviewer` (`model: opus`) on the module and the services
and selectors it imports directly, one level, listing the files it read. For a
view scoped to a school:

- the gate goes through a `get_*_membership` helper or
  `require_any_capability` (`schools/capabilities.py`), never an inline check,
  and a permission key is read only through `has_school_permission` or
  `has_work_permission`;
- `set_current_school` takes the proved membership, never the URL;
- a list narrower than the school applies `data_scope`
  (`get_scoped_enrollment_ids`);
- an object looked up by a client-supplied id is filtered by the membership's
  school;
- a write the interface guards is guarded by the service too;
- each write and detail read has a test refusing a member of another school, a
  member without the key and an inactive member (grep `apps/backend/tests/`
  for the view or the route); a missing one is a proposal for the test.

`tests/schools/test_api_school_scope.py` and
`tests/schools/test_scope_escape_call_sites.py` already pin school-wide reads;
do not re-report what they hold. For a module that resolves no school, check
the permission class, ownership through `request.user`, and personal data in
the response instead.

## contract

Kind `usterka`, prefix `QA`.

Files are `git grep -l createRawSchema -- apps/web/src`. Order: paths containing
`lesson`, `kursanci`, `operacje`, `finanse`, `availability`, `course-` first,
then the rest, each group in byte order, with `wyszukiwarka`, `szkoly-jazdy`,
`school-search` and `school-profile` last. `contractCursor` is the last file
read, wrapping.

For each schema in the file, find the endpoint it parses and its serializer in
`apps/backend`. Report a field the serializer can send as `null` or omit that
the schema requires; an enum member present on one side only; a `DecimalField`
(a string on the wire) parsed as a number; a date or datetime parsed by the
wrong transform from `lib/schemas/transforms.ts`. A mismatch is a full-page
error state for the user, so cite both sides with `path:line`.

## hygiene

Kind `higiena`, prefix `DOC` for a false sentence, `DEBT` for dead code or a
missing test, `QA` when the code contradicts both the doc and `PRODUCT.md`.

Documents, `docsCursor` the last one (or `path#heading`) checked, wrapping:
`docs/features/` in this order: `school-lessons`, `course-documents`,
`school-students`, `courses`, `school-staff`, `availability`, `exams`,
`school-operations`, `finances`, `school-settings`, `auth`, `profile`,
`school-theory`, `theory`, `notifications`, `vehicles`, then the other
`docs/features/*.md`, then `docs/development/*.md`, each tail in byte order. A
document over 300 lines is taken one `##` section per turn.

Run `validate-markdown-links.mjs`, `validate-doc-paths.mjs` and
`validate-env-docs.mjs` first. Then check at most 15 claims, in this order:
every count and every always, only or never rule; claims in sections whose
named code changed since the document's last commit; behavioural claims (who
may do what, which states, which limits, what the user sees) against the
service, serializer and web route. Propose only a claim that would make a
reader act wrongly, never loose wording. Dead code: only symbols the checked
sections name, with `git grep -w` evidence and the open-PR check.

## duplicates

Kind `duplikat`, prefix `WZOR`. Timed: runs when `duplicatesAt` is 7 or more
days back, and is skipped (the date still set) when free memory is under 6 GB
(`(Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory`, in kilobytes).

Run jscpd once per group of `SCAN_GROUPS` in
`scripts/claude/validate-code-duplication.mjs`, each its own call:
`pnpm exec jscpd --reporters json --output .claude/runtime/jscpd-analysis/<group> <group paths>`.
A group's report holds only same-app pairs; ignore `isNew`, since every in-app
clone is baselined. Resolve a name by replacing `\` with `/` and testing
`[ -e "<root>/<name>" ]` against each root of the group, never with Glob, which
reads `[slug]` as a character class.

Rank by `tokens`. Skip a clone under 4 tokens per line, and one made only of
field lists, type or interface declarations, imports, JSX props or form-hook
boilerplate. Group clones that call the same shared function into one class.
Never propose a pair a `SOLID-*` row or `refactor-solid.md` names. Read both
sides: propose only the same behaviour written twice, where one helper,
component or base would serve both.

## dependencies

Kind `zależność`, prefix `NARZ`. Timed: runs when `dependenciesAt` is not today.

`node scripts/claude/validate-dependency-audit.mjs --json`, then parse stdout
as JSON: `{threshold, blocking, accepted, belowThreshold}`. Stdout that does
not parse is a turn that could not finish; exit 1 alone is not an error, and
the DEP0190 line on stderr is harmless.

For each `blocking` entry, drop it if its `id`, a CVE in `cves`, the GHSA in
its `url` or its `module` name already appears in `zadania.md` or either
section of `propozycje.md`. One row per package: the advisory IDs and URL as
evidence, the installed version (`grep -n "^  <module>@" pnpm-lock.yaml`, or
`pinnedVersion` for PyPI), and a criterion of the fixed version named by the
advisory or an accepted exception with a reason. The fix is an install, so it
waits for the owner.
