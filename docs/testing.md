# Testing

The backend uses pytest. School API tests are split by domain under `tests/schools/`.

## Main commands

Run all school tests:

```powershell
podman compose exec backend pytest tests/schools
```

Run a single domain:

```powershell
podman compose exec backend pytest tests/schools/test_exams.py
```

Run Ruff:

```powershell
podman compose exec backend ruff check .
```

Run frontend typecheck:

```powershell
pnpm typecheck
```

## Test helpers

Shared test builders live in:

```text
tests/helpers/schools.py
```

They provide common helpers such as:

- user creation,
- school creation,
- license category lookup,
- availability setup,
- lesson fixtures.

## Test organization

School tests are organized by domain:

```text
tests/schools/test_dashboard.py
tests/schools/test_connections.py
tests/schools/test_staff.py
tests/schools/test_students.py
tests/schools/test_readiness.py
tests/schools/test_vehicles.py
tests/schools/test_availability.py
tests/schools/test_lessons.py
tests/schools/test_announcements.py
tests/schools/test_pricing.py
tests/schools/test_finances.py
tests/schools/test_exams.py
```

## Testing rules

- Keep tests focused on user-visible behavior and API contracts.
- Prefer helpers over repeating setup code.
- Do not update tests to match a regression; fix the application code when tests reveal broken imports, permissions, or contracts.
- Add tests for new permissions and new cross-model synchronization rules.
- When adding a new school module, create or extend a domain test file.
