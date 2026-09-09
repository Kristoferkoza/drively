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
- After every model change, check that the state still agrees:
  `python manage.py makemigrations --check --dry-run` (in the container, through
  the backend wrapper). Drift between models and migrations blocks the PR.
- A numbering conflict (two migrations with the same number on different
  branches) is resolved with `makemigrations --merge` after looking at what each
  one does, never by renumbering files by hand.
- A data migration (`RunPython`) needs all four: a reverse plan, `apps.get_model`
  rather than an imported model, no application model imports, and a test on
  representative data.
- Running migrations against the application database needs explicit interactive
  human approval, and is forbidden in unattended sessions. Pytest test databases
  migrate themselves, and that is allowed.
- Destructive operations (dropping a column or table, `migrate ... zero`,
  `flush`) need a human decision and an auditable path.
