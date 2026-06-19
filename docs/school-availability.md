# School availability

Availability pages manage the real working calendar used when staff schedule driving lessons.

## Routes

Instructor recurring schedule:

```text
/szkoly/[uuid]/szkola/moj-grafik
```

Instructor one-off leave and date exceptions:

```text
/szkoly/[uuid]/szkola/urlopy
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

The same endpoint accepts partial updates. The weekly form sends only `weeklyAvailability`; the date-exception form sends only `dateExceptions`. Server actions keep this flow split into payload parsing, API call factory and route revalidation helpers, so `availability-actions.ts` stays a small composition module.

## Weekly availability

`AvailabilityWeeklyEditor` edits the recurring weekly schedule and supports multiple slots per day. Each enabled day must have at least one non-overlapping range, so instructors and schools can model breaks, split shifts or evening availability without using one-off exceptions. The read-only weekly preview is rendered below the editor instead of in a side column, so long slot lists do not stretch the page horizontally on wide screens.

## Date exceptions and leave

`AvailabilityDateExceptionsEditor` edits one-off date slots and acts as a form shell. Instructor exceptions live in the `Urlopy` tab, while school-wide exceptions live in `Godziny pracy`. The instructor tab uses business labels and presets for `Dodaj urlop całodniowy`, `Dodaj niedostępność godzinową` and `Dodaj dodatkowy termin pracy`, while the school-wide tab keeps the generic exception copy for closures and extra school availability.

- `isAvailable=false` marks an unavailable range, such as instructor leave or school closure,
- `isAvailable=true` marks an additional available range, such as a weekend duty outside the weekly schedule,
- `00:00-23:59` is used for full-day leave or closure; the instructor leave row has a shortcut that fills these hours and marks the row as unavailable.

Date exceptions are submitted as a full replacement list for the selected owner. Removing a row from the form removes that exception on save. Keep future row-level UI changes in `date-exceptions/AvailabilityDateExceptionRow.tsx` instead of growing the editor shell again.

## Conflict handling

The backend rejects availability changes that would invalidate future scheduled lessons. When this happens, the server action shows the backend `conflicts` message as a toast, and the user must first reschedule or cancel the conflicting lessons.

## Important files

- `src/app/(dashboard)/szkoly/[uuid]/szkola/moj-grafik/page.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/urlopy/page.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/godziny-pracy/page.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/moj-grafik/components/AvailabilityWeeklyEditor.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/moj-grafik/components/AvailabilityDateExceptionsEditor.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/moj-grafik/components/date-exceptions/*`
- `src/app/(dashboard)/szkoly/[uuid]/lib/availability-actions.ts` - action exports for instructor and school availability.
- `src/app/(dashboard)/szkoly/[uuid]/lib/availability-payload.ts` - `FormData` parsing, Zod validation and backend payload mapping.
- `src/app/(dashboard)/szkoly/[uuid]/lib/availability-action-factory.ts` - shared PATCH action factory.
- `src/app/(dashboard)/szkoly/[uuid]/lib/availability-revalidation.ts` - route revalidation paths.
- `src/app/(dashboard)/szkoly/[uuid]/lib/availability-schemas.ts` - validates enabled days, per-day slots and overlapping ranges.
