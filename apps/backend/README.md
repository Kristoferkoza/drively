# Drively backend

Backend application for Drively built with Django, Django REST Framework, JWT authentication and PostgreSQL.

## Documentation

Start with the documentation index:

- [Backend documentation](docs/README.md)

Main documents:

- [Architecture](docs/architecture.md)
- [Backend structure](docs/backend.md)
- [Environment configuration](docs/environment.md)
- [API overview](docs/api-overview.md)
- [Public school search](docs/public-school-search.md)
- [Profile preferences](docs/profile-preferences.md)
- [Testing](docs/testing.md)

## Requirements

- Docker or Podman
- Docker Compose or Podman Compose

## First run

Copy the environment file:

```bash
cp .env.example .env
```

The example contains only local defaults and placeholders. Keep real secrets in `.env`, which is ignored by Git. Details are documented in [Environment configuration](docs/environment.md).

Start containers (commands below use Podman; with Docker replace `podman` with `docker`):

```bash
podman compose up --build
```

Run migrations:

```bash
podman compose exec backend python manage.py migrate
```

Import the official theory question catalog before creating demo progress:

```bash
podman compose exec backend python manage.py import_theory_questions /tmp/theory-catalog.xlsx --release-version 2026-07
```

Seed demo data when needed. By default this is real-only: it creates demo user
personas, theory progress, promotions and driver-zone content, but does not
attach any synthetic enrollments, staff, lessons, documents, payments or exams
to the real AUTOWERA/OSK Bulwar schools:

```bash
podman compose exec backend python manage.py seed_demo_data
```

Pass `--with-synthetic-school-data` to additionally enrich AUTOWERA and OSK
Bulwar with a full synthetic operational workflow (enrollments, staff
memberships, instructor assignments, lessons, documents, exams, announcements,
join requests, vehicle operations and a standalone service purchase):

```bash
podman compose exec backend python manage.py seed_demo_data --with-synthetic-school-data
```

Pass `--demo-school <slug>` to enrich a different real school instead of
AUTOWERA. The slug must belong to a school already created by
`seed_school_course_offers` and must have active A and B course offers. The
secondary multi-school instructor scenario always uses OSK Bulwar:

```bash
podman compose exec backend python manage.py seed_demo_data \
  --with-synthetic-school-data --demo-school warszawa-auto-kurs
```

Pass `--reset-demo-school-data` (optionally with `--demo-school <slug>`) to
remove the synthetic school workflow created above without touching the real
school, its offers or provenance. It only deletes rows explicitly registered
by the seeder under the scenario key for that slug, is a safe no-op if the
scenario was never seeded, and is safe to run more than once in a row. This
does not seed anything by itself:

```bash
podman compose exec backend python manage.py seed_demo_data \
  --reset-demo-school-data --demo-school warszawa-auto-kurs
```

The command prints a summary distinguishing the registry-tracked rows it
removed from object types not yet covered by the registry (see
`docs/backlog/seed/00-spec-seed-i-dane-demo.md`, SEED-002, for the current known gaps).

Pass `--with-synthetic-reviews` to generate 40 clearly synthetic `SchoolReview`
rows (public and pending, spread across many months) for `--demo-school`. This
is independent of `--with-synthetic-school-data`: either flag can be passed
alone, or both together. It reuses the same rating-pattern and comment banks
as the real-only reviews service, is idempotent, and is registered under the
same scenario key, so `--reset-demo-school-data` removes it too:

```bash
podman compose exec backend python manage.py seed_demo_data --with-synthetic-reviews
```

Create an administrator account:

```bash
podman compose exec backend python manage.py createsuperuser
```

The admin panel is available at:

```text
http://localhost:8000/admin/
```

## Tests and quality checks

Code quality settings live in `pyproject.toml`. Ruff uses the same line length as Black and also checks import sorting.

```bash
podman compose run --rm backend pytest
podman compose run --rm --no-deps backend ruff check .
```

To apply Ruff autofixes, including import sorting, run:

```bash
podman compose run --rm --no-deps backend ruff check . --fix
```

Black uses the same line length from `pyproject.toml` and is enforced as a formatting gate (part of `nx check backend`):

```bash
podman compose run --rm --no-deps backend black --check .
```

From the workspace root the same checks are available through Nx: `nx test backend`, `nx lint backend`, `nx run backend:format:check`, `nx check backend`.

## API documentation

```text
GET /api/schema/
GET /api/docs/
```

Application endpoints are exposed under `/api/v1/`.
