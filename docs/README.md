# Drively frontend documentation

This directory describes the current frontend implementation. Keep these files in Markdown and update them in the same patch as feature, bugfix, or refactor changes that affect the documented behavior.

## Recommended reading order

1. [Architecture](architecture.md)
2. [API integration](api-integration.md)
3. [Dashboard navigation](dashboard-navigation.md)
4. [Date picker](date-picker.md)
5. [Time input](time-input.md)
6. [Profile preferences](profile-preferences.md)
7. [Public school search](public-school-search.md)
8. [School settings](school-settings.md)
9. [School availability](school-availability.md)
10. [School reviews](school-reviews.md)
11. [School lessons](school-lessons.md)
12. [School exams](school-exams.md)
13. [Notifications](notifications.md)
14. [Payments](payments.md)
15. [License categories](license-categories.md)
16. [Course documents](course-documents.md)
17. [Theory learning](theory-learning.md)
18. [Form refactor audit](form-refactor-audit.md)
19. [Project status](project-status.md)

## Documentation rules

- Document the behavior implemented in code, not planned UI that is not wired yet.
- Prefer small domain documents over one long document.
- When a frontend feature depends on a backend endpoint, document both the page-level contract and the API contract.
- When a manual-test bug is fixed, add or update the document that explains the affected flow.
- Keep known placeholders and intentionally unfinished pages visible in [Project status](project-status.md) until they are replaced by real integrations.
