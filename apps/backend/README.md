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

Start containers:

```bash
docker compose up --build
```

Run migrations:

```bash
docker compose exec backend python manage.py migrate
```

Import the official theory question catalog before creating demo progress:

```bash
docker compose exec backend python manage.py import_theory_questions /tmp/theory-catalog.xlsx
```

Seed demo data when needed:

```bash
docker compose exec backend python manage.py seed_demo_data
```

Create an administrator account:

```bash
docker compose exec backend python manage.py createsuperuser
```

The admin panel is available at:

```text
http://localhost:8000/admin/
```

## Tests and quality checks

Code quality settings live in `pyproject.toml`. Ruff uses the same line length as Black and also checks import sorting.

```bash
docker compose exec backend pytest
docker compose exec backend ruff check .
```

To apply Ruff autofixes, including import sorting, run:

```bash
docker compose exec backend ruff check . --fix
```

Black uses the same line length from `pyproject.toml` and can be used as a formatting gate once the codebase is formatted consistently:

```bash
docker compose exec backend black --check .
```

## API documentation

```text
GET /api/schema/
GET /api/docs/
```

Application endpoints are exposed under `/api/v1/`.
