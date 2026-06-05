# Drively frontend documentation

This directory describes the current frontend implementation. Keep these files in Markdown and update them in the same patch as feature, bugfix, or refactor changes that affect the documented behavior.

## Recommended reading order

1. [Architecture](architecture.md)
2. [API integration](api-integration.md)
3. [Auth flows](auth-flows.md)
4. [Dashboard navigation](dashboard-navigation.md)
5. [Date picker](date-picker.md)
6. [Time input](time-input.md)
7. [Static table pattern](static-table.md)
8. [Conditional rendering](conditional-rendering.md)
9. [Profile](profile.md)
10. [Profile preferences](profile-preferences.md)
11. [Public school search](public-school-search.md)
12. [School students](school-students.md)
13. [School staff](school-staff.md)
14. [School settings](school-settings.md)
15. [School availability](school-availability.md)
16. [School reviews](school-reviews.md)
17. [School lessons](school-lessons.md)
18. [School exams](school-exams.md)
19. [Notifications](notifications.md)
20. [Payments](payments.md)
21. [License categories](license-categories.md)
22. [Course documents](course-documents.md)
23. [Theory learning](theory-learning.md)
24. [Project status](project-status.md)

## Documentation rules

- Document the behavior implemented in code, not planned UI that is not wired yet.
- Prefer small domain documents over one long document.
- When a frontend feature depends on a backend endpoint, document both the page-level contract and the API contract.
- When a manual-test bug is fixed, add or update the document that explains the affected flow.
- Keep known placeholders and intentionally unfinished pages visible in [Project status](project-status.md) until they are replaced by real integrations.
