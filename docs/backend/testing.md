# Testing

The backend uses pytest. Tests are grouped by application area and, for large domains,
by workflow so individual files stay easy to scan.

## Main commands

Run all backend tests:

```powershell
podman compose exec backend pytest
```

Run all school tests:

```powershell
podman compose exec backend pytest tests/schools
```

Run a single domain:

```powershell
podman compose exec backend pytest tests/schools/test_exams.py
```

Run Ruff. The shared configuration lives in `pyproject.toml` and covers linting, import sorting and the line length used by Black:

```powershell
podman compose exec backend ruff check .
```

Apply safe Ruff fixes, including import sorting:

```powershell
podman compose exec backend ruff check . --fix
```

Black shares the same line length from `pyproject.toml`. Use it as a formatting gate once the codebase is formatted consistently:

```powershell
podman compose exec backend black --check .
```

Run frontend typecheck:

```powershell
pnpm typecheck
```

## Test helpers

Shared test builders live in:

```text
tests/helpers/schools.py
tests/helpers/school_search.py
tests/helpers/theory.py
tests/helpers/users.py
```

Use helpers for repeated setup such as:

- user creation and authenticated API clients,
- school creation and license category lookup,
- availability setup and lesson fixtures,
- public search pass-rate fixtures,
- theory question answer helpers.

Keep helpers small and dependency-light. Prefer plain Django ORM builders over adding
factory dependencies unless the test suite grows enough to justify a dedicated library.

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
tests/schools/test_announcements.py
tests/schools/test_pricing.py
tests/schools/test_finances.py
tests/schools/test_exams.py
```

Large school workflows can be split into nested packages:

```text
tests/schools/lessons/test_listing.py
tests/schools/lessons/test_scheduling.py
tests/schools/lessons/test_rescheduling.py
tests/schools/lessons/test_completion.py

tests/schools/search/test_filters.py
tests/schools/search/test_sorting.py
tests/schools/search/test_reviews.py
tests/schools/search/test_course_offers.py
tests/schools/search/test_enrollment.py
```

User account tests are grouped by account workflow:

```text
tests/users/test_auth.py
tests/users/test_email_verification.py
tests/users/test_notifications.py
tests/users/test_password.py
tests/users/test_profile.py
tests/users/test_registration.py
```

Theory tests keep importer-focused checks in `tests/theory/test_question_importer.py` and
split exam/practice behavior by workflow:

```text
tests/theory/test_exam_sessions.py
tests/theory/test_categories.py
tests/theory/test_summary.py
tests/theory/test_mistakes.py
tests/theory/test_quick_review.py
```

## Testing rules

- Keep tests focused on user-visible behavior and API contracts.
- Prefer helpers over repeating setup code.
- Do not update tests to match a regression; fix the application code when tests reveal broken imports, permissions, or contracts.
- Add tests for new permissions and new cross-model synchronization rules.
- When adding a new school module, create or extend a focused domain test file or nested workflow package.


## Media upload checks

Profile-avatar and school-media tests live in `tests/users/test_profile.py` and `tests/schools/test_settings.py`. They cover successful upload, invalid file rejection, oversized and corrupted images, permission checks, delete flow, the 12-hour upload throttle, user-friendly 429 responses with a structured `mediaLimit` payload and the `mediaLimits` payload used by the frontend to disable locked upload controls. Use temporary `MEDIA_ROOT` overrides in tests that write files so local development and CI do not leak generated WebP files into the normal media directory.
