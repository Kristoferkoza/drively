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
14. [School profile area](school-profile.md)
15. [School students](school-students.md)
16. [School staff](school-staff.md)
17. [School settings](school-settings.md)
18. [School availability](school-availability.md)
19. [School reviews](school-reviews.md)
20. [School lessons](school-lessons.md)
21. [School vehicles](school-vehicles.md)
22. [School finances](school-finances.md)
23. [School exams](school-exams.md)
24. [Notifications](notifications.md)
25. [Payments](payments.md)
26. [License categories](license-categories.md)
27. [Course documents](course-documents.md)
28. [Theory learning](theory-learning.md)
29. [Strefa kierowcy](driver-zone.md)
30. [Driver Zone manual testing](driver-zone-manual-testing.md)
31. [Backlog produktowy](backlog/README.md)
32. [Backlog startu w Warszawie i okolicy](backlog/warsaw-launch.md)
33. [Backlog jakości i refactorów](backlog/quality-and-refactors.md)
34. [Project status](project-status.md)

## Documentation rules

- Document the behavior implemented in code, not planned UI that is not wired yet.
- Prefer small domain documents over one long document.
- When a frontend feature depends on a backend endpoint, document both the page-level contract and the API contract.
- When a manual-test bug is fixed, add or update the document that explains the affected flow.
- Keep known placeholders and intentionally unfinished pages visible in [Project status](project-status.md) until they are replaced by real integrations.
- Keep product ideas and future feature lists in `docs/backlog/`; keep implemented behavior in the domain documents outside that folder.
