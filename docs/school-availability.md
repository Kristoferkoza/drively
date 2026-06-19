# School availability

Availability pages manage the real working calendar used when staff schedule driving lessons.

## Routes

Instructor self-service page:

```text
/szkoly/[uuid]/szkola/dostepnosc
```

School-wide settings tab:

```text
/szkoly/[uuid]/szkola/ustawienia/dostepnosc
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

`AvailabilityWeeklyEditor` edits the recurring weekly schedule. The current UI keeps one range per day, matching the previous behavior, while the API contract still supports multiple ranges per day.

## Date exceptions

`AvailabilityDateExceptionsEditor` edits one-off date slots and now acts as a form shell. Date row rendering, the empty state and add/save actions live in `components/date-exceptions/*`, while date normalization, sorting and the default new-row value live in `dateExceptionHelpers.ts`.

- `isAvailable=false` marks an unavailable range, such as instructor leave or school closure,
- `isAvailable=true` marks an additional available range, such as a weekend duty outside the weekly schedule,
- `00:00-23:59` is used for full-day leave or closure.

Date exceptions are submitted as a full replacement list for the selected owner. Removing a row from the form removes that exception on save. Keep future row-level UI changes in `date-exceptions/AvailabilityDateExceptionRow.tsx` instead of growing the editor shell again.

## Conflict handling

The backend rejects availability changes that would invalidate future scheduled lessons. When this happens, the server action shows the backend `conflicts` message as a toast, and the user must first reschedule or cancel the conflicting lessons.

## Important files

- `src/app/(dashboard)/szkoly/[uuid]/szkola/dostepnosc/page.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/ustawienia/dostepnosc/page.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/dostepnosc/components/AvailabilityWeeklyEditor.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/dostepnosc/components/AvailabilityDateExceptionsEditor.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/szkola/dostepnosc/components/date-exceptions/*`
- `src/app/(dashboard)/szkoly/[uuid]/lib/availability-actions.ts` - action exports for instructor and school availability.
- `src/app/(dashboard)/szkoly/[uuid]/lib/availability-payload.ts` - `FormData` parsing, Zod validation and backend payload mapping.
- `src/app/(dashboard)/szkoly/[uuid]/lib/availability-action-factory.ts` - shared PATCH action factory.
- `src/app/(dashboard)/szkoly/[uuid]/lib/availability-revalidation.ts` - route revalidation paths.
- `src/app/(dashboard)/szkoly/[uuid]/lib/availability-schemas.ts`
