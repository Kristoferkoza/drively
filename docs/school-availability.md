# School availability

Availability pages manage the real working calendar used when staff schedule driving lessons.

## Routes

Instructor self-service page:

```text
/szkoly/[uuid]/dostepnosc
```

School-wide settings tab:

```text
/szkoly/[uuid]/ustawienia/dostepnosc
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

The same endpoint accepts partial updates. The weekly form sends only `weeklyAvailability`; the date-exception form sends only `dateExceptions`.

## Weekly availability

`AvailabilityWeeklyEditor` edits the recurring weekly schedule. The current UI keeps one range per day, matching the previous behavior, while the API contract still supports multiple ranges per day.

## Date exceptions

`AvailabilityDateExceptionsEditor` edits one-off date slots:

- `isAvailable=false` marks an unavailable range, such as instructor leave or school closure,
- `isAvailable=true` marks an additional available range, such as a weekend duty outside the weekly schedule,
- `00:00-23:59` is used for full-day leave or closure.

Date exceptions are submitted as a full replacement list for the selected owner. Removing a row from the form removes that exception on save.

## Conflict handling

The backend rejects availability changes that would invalidate future scheduled lessons. When this happens, the server action shows the backend `conflicts` message as a toast, and the user must first reschedule or cancel the conflicting lessons.

## Important files

- `src/app/(dashboard)/szkoly/[uuid]/dostepnosc/page.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/ustawienia/dostepnosc/page.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/dostepnosc/components/AvailabilityWeeklyEditor.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/dostepnosc/components/AvailabilityDateExceptionsEditor.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/lib/availability-actions.ts`
- `src/lib/availability/schemas.ts`
