# Form refactor audit

This audit tracks form code that still needs to be moved toward shared shadcn + React Hook Form patterns. Keep it updated whenever a form is migrated, removed, or intentionally left as a plain server-action form.

## Current source coverage

The current source tree contains 23 semantic `<form>` elements. Most remaining forms submit to server actions through `FormData`; those should be migrated gradually so each patch stays small and easy to verify with `pnpm typecheck` and `pnpm lint`.

## Already aligned with React Hook Form

These forms already use React Hook Form and the shared adapters from `src/components/form-fields`:

- `src/app/(auth)/logowanie/components/LoginForm.tsx`
- `src/app/(auth)/rejestracja/components/RegisterWizard.tsx` with `StepPersonal.tsx` and `StepConfirmation.tsx`
- `src/app/(auth)/reset-hasla/[uid]/[token]/components/ResetPasswordForm.tsx`
- `src/app/(auth)/zapomnialem-hasla/page.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/ogloszenia/components/AnnouncementCreateDialogForm.tsx`
- `src/app/(dashboard)/profil/bezpieczenstwo/components/ChangePasswordCard.tsx`
- `src/app/(dashboard)/moje-kursy/components/CourseExamsCard.tsx`
- `src/app/(dashboard)/moje-kursy/components/CourseReviewCard.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/dokumenty/components/DocumentUpdateForm.tsx`
- `src/components/course-readiness/CourseDocumentUploadForm.tsx`
- `src/components/course-readiness/CourseReadinessForm.tsx`
- `src/components/school-code/SchoolCodeInput.tsx`

## Simple forms for quick migration

These forms are small and should be good candidates for the next low-risk patches. They mostly need field adapters, form messages, and minor server-action wiring cleanup:

- `src/app/(dashboard)/szkoly/[uuid]/lekcje/nadchodzace/components/CancelLessonDialog.tsx`

## Multi-step or stateful forms

These forms manage larger local state, conditional fields, or dynamic row collections. Migrate them after the simple forms, preferably one feature area at a time:

- `src/app/(dashboard)/profil/dane/components/ProfilePersonalTab.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/cennik/components/CourseOfferDialog.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/dostepnosc/components/AvailabilityDateExceptionsEditor.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/lekcje/nadchodzace/components/LessonScheduleDialog.tsx`

## Server-action forms to migrate carefully

These forms currently rely on plain `FormData` and `useActionState`. They can keep the lightweight `form-controls` wrappers temporarily, but new fields should still use shared input/select/date components:

- `src/app/(dashboard)/szkoly/[uuid]/dostepnosc/components/AvailabilityWeeklyEditor.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/egzaminy/components/ExamForm.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/pojazdy/components/VehicleDialog.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/ustawienia/components/SchoolDataSettingsForm.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/ustawienia/components/SchoolOrganizationSettingsForm.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/ustawienia/components/SchoolPreferencesSettingsForm.tsx`

## Forms that need stronger shared components first

These areas should not be migrated by copy-pasting many local `FormField` blocks. Add or improve shared adapters first:

- Availability editors need reusable time-range and date-exception field groups.
- Course offers need a reusable dynamic extras field array and checkbox row pattern.
- Course readiness now uses `CheckboxFormField`; add a dedicated checklist field group only when another feature needs the same grouped layout.
- File/document forms should use `FileFormField` with a shared Zod upload schema instead of local file input wiring.
- Masked or normalized text fields should use `InputFormField.formatValue` before introducing one-off `FormField` render blocks.
- Profile personal data needs a read-only display mode that can share labels, descriptions, and errors with editable React Hook Form fields.

## Recommended migration order

1. Finish simple non-dialog forms: cancellation dialogs.
2. Move school settings forms to React Hook Form while preserving server-action submission semantics.
3. Add shared compound field groups for availability, course offers, and readiness checklists.
4. Migrate the large stateful dialogs after their missing field groups exist.

Each migration patch should update this audit, reuse `src/components/form-fields`, avoid native `<select>` and `input type="date"`, and keep Zod schemas on the v4 API.
