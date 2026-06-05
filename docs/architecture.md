# Architecture

Drively is split into a Django backend and a Next.js frontend. The application currently focuses on driving school workflows: course enrollment, school staff work panel, lessons, documents, payments, availability, vehicles, and exams.

## High-level modules

### Backend

The backend exposes REST endpoints under `/api/v1/`. The school domain is implemented in `apps/schools` and is intentionally split by domain after the school panel grew beyond one file.

Important backend areas:

- `apps/schools/models/` — school, offer, staff, lesson, availability, document, payment, exam, review, announcement and vehicle models grouped by domain, with public imports re-exported from `apps.schools.models`.
- `apps/schools/api/` — HTTP layer grouped by domain; URL modules import view classes directly from concrete API modules instead of going through compatibility barrels.
- `apps/schools/serializers/` — request and response DTOs grouped by domain.
- `apps/schools/presenters/` — small payload-formatting helpers shared by serializers, selectors and services.
- `apps/schools/selectors/` — query and filtering helpers.
- `apps/schools/services/` — business operations and state synchronization.
- `apps/schools/permissions.py` — centralized work panel permissions.
- `apps/common/demo_seed/` — demo data builders used by `seed_demo_data`.

### Frontend

The frontend uses Next.js App Router. The school work panel lives under:

```text
src/app/(dashboard)/szkoly/[uuid]/
```

Shared frontend areas:

- `src/lib/work-permissions/` — work panel permission presets and access helpers.
- `src/lib/status/` — status label and badge variant helpers.
- `src/components/entity/` — small reusable list/table/filter components.

## Layering rules

Backend endpoint code should stay thin:

- API modules handle HTTP, auth, status codes, and serializer usage.
- Selectors build querysets, apply filters and can use presenters for already-queried aggregate payloads.
- Services mutate state, synchronize related models, trigger notifications and can use presenters for generated files or notifications.
- Serializers validate input and shape output.
- Presenters keep shared response-formatting helpers that must not live in serializers when selectors or services need them.
- Models define persistence and low-level domain constraints.

Frontend page code should also stay thin:

- Page files resolve access and load data.
- `lib/api.ts` talks to backend endpoints.
- `lib/actions.ts` contains server actions and redirects/revalidation.
- `lib/schemas.ts` validates API DTOs and form input.
- `lib/types.ts` keeps local module types that are not direct API schemas.
- Components render UI and delegate mutations to actions.

## School API import rules

The school API used to rely on broad compatibility barrels that re-exported view classes and shared API dependencies. This made individual URL and view modules harder to read and increased the chance of import cycles.

Current rules:

- Import Django/DRF utilities directly in each API module.
- Import view classes in `apps/schools/urls.py` and `apps/schools/dashboard_urls.py` directly from concrete `apps/schools/api/<domain>.py` modules.
- Import domain models from `apps.schools.models`; keep concrete model module paths internal to the package.
- Import read-only query helpers from `apps/schools/selectors/<domain>.py`.
- Import write/business operations from `apps/schools/services/<domain>.py`.
- Import serializers from concrete modules such as `apps/schools/serializers/lessons.py` or `apps/schools/serializers/documents/read.py`; do not rely on `apps.schools.serializers` as a broad barrel.
- Import shared payload-formatting helpers from `apps/schools/presenters/<domain>.py`; selectors and services should not import from `apps/schools/serializers`.
- Keep work-panel membership lookups in `apps/schools/api/memberships.py`, because they are HTTP-facing authorization helpers.
- Keep dashboard payload aggregation in `apps/schools/selectors/dashboard/`; `payload.py` composes the response from smaller lesson, student, staff, vehicle, finance, pricing, review and announcement selectors.

Model modules are split by domain under `apps/schools/models/`. Existing call sites should continue importing from `apps.schools.models` so future internal moves do not cascade through serializers, selectors, services and tests.
