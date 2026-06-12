# Drively frontend documentation

This directory describes the current frontend implementation. Keep these files in Markdown and update them in the same patch as feature, bugfix, or refactor changes that affect the documented behavior.

## Recommended reading order

1. [Architecture](architecture.md)
2. [Refactor cleanup backlog](refactor-cleanup-backlog.md)
3. [API integration](api-integration.md)
4. [Auth flows](auth-flows.md)
5. [Dashboard navigation](dashboard-navigation.md)
6. [Date picker](date-picker.md)
7. [Time input](time-input.md)
8. [Static table pattern](static-table.md)
9. [Testing](testing.md)
10. [Conditional rendering](conditional-rendering.md)
11. [Profile](profile.md)
12. [Profile preferences](profile-preferences.md)
13. [Public school search](public-school-search.md)
14. [School students](school-students.md)
15. [School staff](school-staff.md)
16. [School settings](school-settings.md)
17. [School availability](school-availability.md)
18. [School reviews](school-reviews.md)
19. [School lessons](school-lessons.md)
20. [School exams](school-exams.md)
21. [Notifications](notifications.md)
22. [Payments](payments.md)
23. [License categories](license-categories.md)
24. [Course documents](course-documents.md)
25. [Theory learning](theory-learning.md)
26. [Strefa kierowcy](driver-zone.md)
27. [Backlog Strefy kierowcy](driver-zone-backlog.md)
28. [Project status](project-status.md)

## Documentation rules

- Document the behavior implemented in code, not planned UI that is not wired yet.
- Prefer small domain documents over one long document.
- When a frontend feature depends on a backend endpoint, document both the page-level contract and the API contract.
- When a manual-test bug is fixed, add or update the document that explains the affected flow.
- Keep known placeholders and intentionally unfinished pages visible in [Project status](project-status.md) until they are replaced by real integrations.
