# Drively project documentation

This directory describes the current architecture and business rules of Drively. The documentation is intentionally kept in Markdown so it can evolve together with code changes.

## Recommended reading order

1. [Architecture](architecture.md)
2. [Backend](backend.md)
3. [Frontend](frontend.md)
4. [API overview](api-overview.md)
5. [School panel](school-panel.md)
6. [Course lifecycle](course-lifecycle.md)
7. [Permissions](permissions.md)
8. [Testing](testing.md)

## Domain documentation

- [Availability](availability.md)
- [Vehicles](vehicles.md)
- [Finances](finances.md)
- [Payments](payments.md)
- [Documents](documents.md)
- [Exams](exams.md)
- [Public school search](public-school-search.md)
- [School settings](school-settings.md)
- [School lessons](school-lessons.md)
- [Reviews](reviews.md)
- [Notifications](notifications.md)
- [Theory question import](theory-question-import.md)
- [Profile preferences](profile-preferences.md)

## Architecture decisions

- [ADR 0001: Split school modules by domain](decisions/0001-school-modules.md)

## Documentation rules

- Prefer short domain documents over one large file.
- Update the relevant document in the same commit as a larger feature or refactor.
- Document decisions and invariants, not only endpoint lists.
- When behavior changes, update examples and lifecycle notes.
