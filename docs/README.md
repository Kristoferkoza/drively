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
8. [Demo scenarios](demo-scenarios.md)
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
20. [School vehicles](school-vehicles.md)
21. [School finances](school-finances.md)
22. [School exams](school-exams.md)
23. [Notifications](notifications.md)
24. [Payments](payments.md)
25. [License categories](license-categories.md)
26. [Course documents](course-documents.md)
27. [Theory learning](theory-learning.md)
28. [Strefa kierowcy](driver-zone.md)
29. [Driver Zone manual testing](driver-zone-manual-testing.md)
30. [Backlog produktowy](backlog/README.md)
31. [Backlog startu w Warszawie i okolicy](backlog/warsaw-launch.md)
32. [Backlog jakości i refactorów](backlog/quality-and-refactors.md)
33. [Project status](project-status.md)

## Documentation rules

- Document the behavior implemented in code, not planned UI that is not wired yet.
- Prefer small domain documents over one long document.
- When a frontend feature depends on a backend endpoint, document both the page-level contract and the API contract.
- When a manual-test bug is fixed, add or update the document that explains the affected flow.
- Keep known placeholders and intentionally unfinished pages visible in [Project status](project-status.md) until they are replaced by real integrations.
- Keep product ideas and future feature lists in `docs/backlog/`; keep implemented behavior in the domain documents outside that folder.
