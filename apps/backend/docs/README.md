# Drively project documentation

This directory describes the current architecture and business rules of Drively. The documentation is intentionally kept in Markdown so it can evolve together with code changes.

## Recommended reading order

1. [Architecture](architecture.md)
2. [Backend](backend.md)
3. [Environment configuration](environment.md)
4. [Frontend](frontend.md)
5. [API overview](api-overview.md)
6. [School panel](school-panel.md)
7. [Course lifecycle](course-lifecycle.md)
8. [Permissions](permissions.md)
9. [Testing](testing.md)
10. [Device handoff](device-handoff.md)

## Domain documentation

- [Availability](availability.md)
- [Vehicles](vehicles.md)
- [Finances](finances.md)
- [Payments](payments.md)
- [Documents](documents.md)
- [Exams](exams.md)
- [Public school search](public-school-search.md)
- [School settings](school-settings.md)
- [School services](school-services.md)
- [School lessons](school-lessons.md)
- [Reviews](reviews.md)
- [Notifications](notifications.md)
- [Strefa kierowcy](driver-zone.md)
- [Theory question import](theory-question-import.md)
- [Profile preferences](profile-preferences.md)

## Backlog

- [Backend backlog](backlog/README.md)
- [School operations backlog](backlog/school-operations.md)
- [Seed and demo data backlog](backlog/seed-and-demo-data.md)
- [Driver Zone backend backlog](backlog/driver-zone.md)

## Architecture decisions

- [ADR 0001: Split school modules by domain](../../../docs/decisions/0001-school-modules.md) (moved to the shared `docs/decisions/`)

## Documentation rules

- Prefer short domain documents over one large file.
- Update the relevant document in the same commit as a larger feature or refactor.
- Document decisions and invariants, not only endpoint lists.
- When behavior changes, update examples and lifecycle notes.
- Keep planned work and product ideas in `docs/backlog/`; keep implemented behavior in the domain documents outside that folder.
