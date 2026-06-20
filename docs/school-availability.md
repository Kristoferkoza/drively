# School availability

Availability pages manage the real working calendar used when staff schedule driving lessons.

## Routes

Instructor recurring schedule:

```text
/szkoly/[uuid]/szkola/moj-grafik
```

Instructor vacation and one-off unavailability:

```text
/szkoly/[uuid]/szkola/urlopy
```

Instructor extra one-off work slots:

```text
/szkoly/[uuid]/szkola/dodatkowa-dostepnosc
```

School-wide working hours and school date exceptions:

```text
/szkoly/[uuid]/szkola/godziny-pracy
```

## Backend endpoints

Instructor availability is backed by:

```text
GET/PATCH /api/v1/schools/memberships/{school_uuid}/availability/me/
```

School availability is backed by:

```text
GET/PATCH /api/v1/schools/memberships/{school_uuid}/availability/
```

The same endpoint accepts partial updates. The weekly form sends only `weeklyAvailability`, while school-wide date exceptions still use `dateExceptions` replacement semantics. Instructor `Urlopy` and `Dodatkowe terminy` use dedicated `POST/DELETE /availability/me/date-exceptions/` actions for individual rows, so adding or removing one entry no longer replaces the whole exception list. Server actions keep this flow split into payload parsing, API calls and route revalidation helpers, so `availability-actions.ts` stays a small composition module.

## Weekly availability

`AvailabilityWeeklyEditor` edits the recurring weekly schedule and supports multiple slots per day. Each enabled day must have at least one non-overlapping range, so instructors and schools can model breaks, split shifts or evening availability without using one-off exceptions. The read-only weekly preview is rendered below the editor instead of in a side column, so long slot lists do not stretch the page horizontally on wide screens.

## Vacations and extra availability

Instructor date exceptions are split into two business flows instead of one technical exception editor:

- `Urlopy` creates full-day unavailable ranges from a date range `od-do` and stores them as `isAvailable=false` rows with `00:00-23:59` hours.
- `Dodatkowe terminy` creates a single-day extra work slot and stores it as an `isAvailable=true` row with the selected time range.

Both flows show a confirmation dialog before saving. The dialogs use the shared project `DatePicker` components instead of native date inputs. Their content is scrollable, so long lesson-conflict or overlap summaries stay usable on smaller screens. The vacation dialog summarizes the date range, calendar day count, how many selected days are part of the instructor's weekly schedule and lesson conflicts returned by backend preview. The extra work-slot dialog summarizes the date, time range and additional hours, and warns when the selected range overlaps the standard weekly schedule. It does not show lesson-conflict warnings, because adding available time cannot invalidate existing lessons and preview conflicts may come from unrelated already planned unavailability rows. If the chosen day already has a vacation or another unavailable range, the UI blocks the flow before preview and opens a dialog that sends the user to `Urlopy` to remove that unavailable period first. If the chosen range overlaps an existing extra work slot, the UI shows a friendly duplicate-range dialog before calling preview, so users are asked to change hours or remove the older slot instead of seeing a technical validation error. If the overlap with the weekly schedule leaves corrected ranges, the dialog saves only those effective extra fragments after confirmation. A single selected range can therefore create several date exception rows when the standard weekly schedule splits the real extra availability into separate parts.

Both views show already planned entries below the form. Vacation entries and extra availability entries are filtered separately in the UI and use a full-width operational list instead of nested cards. The list header shows a short description and item count, full-day vacation rows display `Cały dzień` instead of technical `00:00-23:59` hours, and each row keeps the delete action next to the affected date range. Adjacent full-day vacation rows with the same note are grouped visually into one date range, and deleting that grouped range sends all row UUIDs to the backend. Delete buttons are domain-specific: extra work slots use `Usuń termin`, a single unavailable day uses `Usuń dzień`, and grouped vacations use `Usuń cały zakres (N dni)`. Adding a new entry sends only the new exception row or rows. Extra availability can send multiple rows from one confirmation when backend overlap suggestions contain several disjoint fragments. Preview still uses the full proposed exception list so the backend can calculate lesson conflicts and weekly-schedule overlaps before the user confirms.

## School-wide date exceptions

`AvailabilityDateExceptionsEditor` remains the generic one-off date exception form for school-wide working hours in `Godziny pracy`.

- `isAvailable=false` marks an unavailable range, such as school closure,
- `isAvailable=true` marks an additional available range, such as a weekend duty outside the weekly schedule,
- `00:00-23:59` is used for full-day closure.

Date exceptions are submitted as a full replacement list for the selected owner. Removing a row from the form removes that exception on save. Keep future row-level UI changes in `date-exceptions/AvailabilityDateExceptionRow.tsx` instead of growing the editor shell again.

## Conflict handling

The backend rejects availability changes that would invalidate future scheduled lessons. Before confirmation, vacation dialogs call the backend preview endpoint to show lesson conflicts. Extra-availability dialogs call the same preview endpoint only for weekly-schedule overlap suggestions and intentionally ignore lesson-conflict payloads, because those conflicts are relevant for unavailability changes, not for adding additional available time. Final `POST/DELETE` actions remain protected by the backend conflict validation, so concurrent changes cannot bypass the server-side source of truth.

## Important files

- `src/app/(dashboard)/szkoly/[uuid]/szkola/moj-grafik/page.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/urlopy/page.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/urlopy/components/VacationLeaveEditor.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/dodatkowa-dostepnosc/page.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/dodatkowa-dostepnosc/components/ExtraAvailabilityEditor.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/godziny-pracy/page.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/moj-grafik/components/AvailabilityWeeklyEditor.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/moj-grafik/components/AvailabilityDateExceptionsEditor.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/moj-grafik/components/date-exceptions/*`
- `src/app/(dashboard)/szkoly/[uuid]/lib/availability-actions.ts` - action exports for instructor and school availability.
- `src/app/(dashboard)/szkoly/[uuid]/lib/availability-payload.ts` - `FormData` parsing, Zod validation and backend payload mapping.
- `src/app/(dashboard)/szkoly/[uuid]/lib/availability-action-factory.ts` - shared PATCH action factory.
- `src/app/(dashboard)/szkoly/[uuid]/lib/availability-revalidation.ts` - route revalidation paths.
- `src/app/(dashboard)/szkoly/[uuid]/lib/availability-schemas.ts` - validates enabled days, per-day slots and overlapping ranges.
