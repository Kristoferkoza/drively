# Driver Zone manual testing checklist

Use this checklist before marking `Strefa kierowcy` as ready for broader product testing. The goal is to verify the complete learner-facing flow, not every visual permutation.

## Preconditions

- Run the frontend against a backend seed that includes Driver Zone materials, legal updates, job offers and at least one staff user.
- Run the checks from the repository root before manual testing:

```powershell
pnpm check
pnpm build
```

- Prepare two browser sessions:
    - a regular authenticated learner,
    - a staff account with Driver Zone moderation access.

## 1. Hub and learner journey

### Regular learner

1. Open `/strefa-kierowcy`.
2. Confirm that the hub renders:
    - the personalized `Droga do prawa jazdy` preview,
    - the main content cards,
    - thematic topic cards,
    - legal alerts,
    - featured posts.
3. Confirm that the preview links to `/strefa-kierowcy/droga-do-prawa-jazdy`.
4. Open `/strefa-kierowcy/droga-do-prawa-jazdy`.
5. Confirm that the page renders:
    - metrics,
    - status panel,
    - learner journey checklist,
    - primary actions,
    - all step cards.
6. Change preferences on `/strefa-kierowcy/preferencje` and return to the hub.
7. Confirm that the hub preview and the full journey page use the updated city, license category and course stage.
8. Confirm that every CTA from the journey points to an existing route and does not show a 404.

### Acceptance criteria

- The learner can understand where they are in the journey, what the next action is and where to click next.
- Missing preferences result in a clear prompt to configure preferences instead of an empty or broken state.
- The hub and the full learner journey page show the same active step and checklist summary.

## 2. Personalized recommendations and preferences

1. Open `/strefa-kierowcy/preferencje`.
2. Update city, course stage, license categories, topics, learning categories and job-offer types.
3. Save the form and reload the page.
4. Confirm that saved values persist.
5. Open `/strefa-kierowcy/dla-mnie`.
6. Confirm that recommendations are rendered for the saved preferences.
7. Return to `/strefa-kierowcy` and confirm that the learner journey preview reflects the updated preferences.

### Acceptance criteria

- Preferences are persistent and do not reset after reload.
- Recommendation sections render useful empty states when the seed has no matching content.
- The learner journey does not duplicate recommendation logic; it links users to the dedicated recommendations page where appropriate.

## 3. Educational materials

1. Open `/strefa-kierowcy/materialy`.
2. Test search, inline filters, advanced filter sheet and sorting.
3. Open a material detail page.
4. Save and unsave the material.
5. Mark and unmark the material as completed.
6. Add, update and remove a rating.
7. Open saved materials at `/strefa-kierowcy/materialy/zapisane`.
8. Open completed materials at `/strefa-kierowcy/materialy/przerobione`.
9. Submit a new material from `/strefa-kierowcy/materialy/zglos`.

### Acceptance criteria

- Lists stay on dedicated subpages; the hub does not turn into a mixed feed.
- Interactions update after refresh and do not require client-only mock state.
- Form validation errors are visible next to relevant fields.
- The user's submitted material appears in `/strefa-kierowcy/moje-zgloszenia` with a moderation status.

## 4. Legal updates and notifications

1. Open `/strefa-kierowcy/aktualnosci`.
2. Test search, filters and sorting.
3. Open a legal update detail page.
4. Report the post and confirm that repeated reports update the existing report instead of creating duplicate UI noise.
5. Open `/strefa-kierowcy/aktualnosci/powiadomienia`.
6. Create, update and delete a notification subscription.

### Acceptance criteria

- Legal alerts are visually distinguishable from regular updates.
- Notification subscriptions persist after reload.
- The UI handles an empty subscriptions list without layout jumps.

## 5. Job offers

1. Open `/strefa-kierowcy/praca`.
2. Test job-offer filters: type, work mode, experience level and salary range.
3. Open a job-offer detail page.
4. Save and unsave the offer.
5. Submit a new job offer from `/strefa-kierowcy/praca/zglos`.
6. Confirm that the offer appears in `/strefa-kierowcy/moje-zgloszenia`.

### Acceptance criteria

- Job-offer metadata is readable on mobile and desktop.
- Application/contact fields are shown only when they exist.
- Salary filters do not break when an offer has missing or partial salary data.

## 6. User submissions

1. Open `/strefa-kierowcy/moje-zgloszenia` as a regular user.
2. Confirm that material and job-offer submissions show:
    - type,
    - status,
    - submission date,
    - rejection reason when present,
    - moderator note when present,
    - status-history timeline.
3. For a rejected job offer, confirm that the renew action is available when the backend allows it.

### Acceptance criteria

- The user can understand what happened to each submitted item.
- Rejection copy is actionable and does not expose internal moderator-only details.

## 7. Thematic guides and tools

1. Open `/strefa-kierowcy/formalnosci`.
2. Open `/strefa-kierowcy/egzamin`.
3. Open `/strefa-kierowcy/po-zdaniu`.
4. Open `/strefa-kierowcy/kariera-kierowcy`.
5. Open `/strefa-kierowcy/narzedzia`.
6. Test each local tool:
    - cost calculator,
    - learner checklist,
    - readiness simulation,
    - theory study planner,
    - pre-exam driving plan,
    - instructor-question generator.
7. Open `/strefa-kierowcy/po-zdaniu/przypomnienia` and create, update and delete a reminder.

### Acceptance criteria

- Thematic guides link back to real Driver Zone sections instead of duplicating content.
- Local tools can be used without saved backend state and clearly communicate when data is only a local helper.
- Reminders persist after reload.

## 8. Staff moderation

### Staff user

1. Open `/strefa-kierowcy/moderacja/oczekujace`.
2. Publish a pending educational material.
3. Reject a pending job offer with a normalized reason and moderator note.
4. Confirm that moderation stats update after actions.
5. Open `/strefa-kierowcy/moderacja/zgloszenia`.
6. Restore a valid reported post.
7. Archive a problematic reported post with a moderator note.

### Regular learner

1. Try to open both moderation URLs.
2. Confirm that the learner cannot access staff-only moderation data.

### Acceptance criteria

- Staff actions revalidate the affected public lists and detail pages.
- Regular users cannot access moderation pages or actions.
- Moderator notes are shown only where intended.

## 9. Responsive and empty-state sweep

Run the key routes on mobile and desktop widths:

- `/strefa-kierowcy`,
- `/strefa-kierowcy/droga-do-prawa-jazdy`,
- `/strefa-kierowcy/materialy`,
- `/strefa-kierowcy/praca`,
- `/strefa-kierowcy/aktualnosci`,
- `/strefa-kierowcy/narzedzia`,
- moderation queues for staff.

For each route, verify:

- no horizontal overflow,
- filter sheets open and close correctly,
- cards have clear primary actions,
- empty states explain what happened,
- loading and mutation states do not create duplicate submissions.

## Ready-for-manual-testing definition

`Strefa kierowcy` can be treated as ready for full manual testing when:

- `pnpm check` passes,
- `pnpm build` passes,
- all routes listed above are reachable,
- the learner journey and hub preview reflect saved preferences,
- learner interactions persist after reload,
- staff moderation flows work for both pending submissions and reports,
- the only remaining Driver Zone items in `docs/backlog/driver-zone.md` are explicitly marked as future integrations, deeper personalization or post-MVP enhancements.
