---
paths:
  - "apps/backend/**/models/**"
  - "apps/backend/**/models.py"
  - "apps/backend/**/migrations/**"
---
# Django migrations

- Never edit the operations of a migration that may already have been applied
  outside your own environment; write a follow-up migration instead. The ban is
  on what the migration does, not on the comment above it: a header or a
  docstring carries no state, so rewording one changes nothing a database has
  already recorded.
- Deleting a model does not free the callables its `FileField` named. The
  historical migrations import the storage callable and the `upload_to`
  function by dotted path, and Django calls the storage callable while it
  rebuilds that historical field, so removing either breaks every database
  built from zero, every pytest run included. Keep them importable as minimal
  shims whose comment says only migration history uses them, until the history
  is squashed; `private_document_storage` and
  `course_document_attachment_upload_path` in `apps/schools/models/utils.py`
  are the precedent.
- After every model change, check that the state still agrees:
  `pnpm nx run backend:migrations:check`. Drift between models and migrations
  blocks the PR.
- Deleting a model: the autodetector removes its fields one by one
  (`RemoveField`) and puts `DeleteModel` last, so a `UniqueConstraint` naming a
  removed column raises `FieldDoesNotExist` at `migrate` although
  `makemigrations` passed. Drop the `RemoveField` operations of the deleted
  model and move `DeleteModel` before the field removals in related tables.
- A data migration that creates content also runs on every test database
  (`pytest.ini` has no `--no-migrations`), and it breaks each test that counts
  rows globally (`objects.count() == 0`, `totalCount == 1`). Count them first
  (`grep -rn "objects.count()\|totalCount" apps/backend/tests/<area>`). The
  repair that is not a weakened assertion: measure before and after, or clear
  the start state the test builds on explicitly.
- A numbering conflict (two migrations with the same number on different
  branches) is resolved with `makemigrations --merge` after looking at what each
  one does, never by renumbering files by hand.
- A data migration (`RunPython`) needs all four: a reverse plan, `apps.get_model`
  rather than an imported model, no application model imports, and a test on
  representative data.
- Which databases a migration may run against is decided in
  `.claude/rules/security.md` alone.
- Destructive operations (dropping a column or table, `migrate ... zero`,
  `flush`) need a human decision and an auditable path.
