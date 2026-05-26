# Architecture

Drively is split into a Django backend and a Next.js frontend. The application currently focuses on driving school workflows: course enrollment, school staff work panel, lessons, documents, payments, availability, vehicles, and exams.

## High-level modules

### Backend

The backend exposes REST endpoints under `/api/v1/`. The school domain is implemented in `apps/schools` and is intentionally split by domain after the school panel grew beyond one file.

Important backend areas:

- `apps/schools/models.py` — school, course, lesson, availability, document, payment, exam, and vehicle models.
- `apps/schools/api/` — HTTP layer grouped by domain.
- `apps/schools/serializers/` — request and response DTOs grouped by domain.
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
- Selectors build querysets and apply filters.
- Services mutate state, synchronize related models, and trigger notifications.
- Serializers validate input and shape output.
- Models define persistence and low-level domain constraints.

Frontend page code should also stay thin:

- Page files resolve access and load data.
- `lib/api.ts` talks to backend endpoints.
- `lib/actions.ts` contains server actions and redirects/revalidation.
- `lib/schemas.ts` validates API DTOs and form input.
- `lib/types.ts` keeps local module types that are not direct API schemas.
- Components render UI and delegate mutations to actions.
