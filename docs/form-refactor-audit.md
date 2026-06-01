# Form refactor audit

This audit tracks form code that still needs to be moved toward shared shadcn + React Hook Form patterns. Keep it updated whenever a form is migrated, removed, or intentionally left as a plain server-action form.

## Current source coverage

The current source tree contains 23 semantic `<form>` elements. The known semantic forms are now aligned with React Hook Form, shadcn `Form`, Zod schemas and shared field adapters, including forms that still submit to server actions through native `FormData`.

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
- `src/app/(dashboard)/szkoly/[uuid]/lekcje/nadchodzace/components/CancelLessonDialog.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/ustawienia/components/SchoolPreferencesSettingsForm.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/ustawienia/components/SchoolOrganizationSettingsForm.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/ustawienia/components/SchoolDataSettingsForm.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/dostepnosc/components/AvailabilityWeeklyEditor.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/egzaminy/components/ExamForm.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/pojazdy/components/VehicleDialog.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/cennik/components/CourseOfferDialog.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/dostepnosc/components/AvailabilityDateExceptionsEditor.tsx`
- `src/app/(dashboard)/profil/dane/components/ProfilePersonalTab.tsx`
- `src/app/(dashboard)/szkoly/[uuid]/lekcje/nadchodzace/components/LessonScheduleDialog.tsx`

## Form-like interactive controls aligned with React Hook Form

These components are not all counted as semantic app `<form>` entries from the original audit, but they collect user input and should follow the same field-adapter rules:

- `src/app/(dashboard)/szkoly/[uuid]/ogloszenia/components/AnnouncementEditDialog.tsx`
- `src/app/(auth)/sprawdz-email/components/CheckEmailCard.tsx`
- `src/app/(dashboard)/profil/akcje/components/DeleteAccountCard.tsx`

## Multi-step or stateful forms

No known remaining semantic forms currently use the legacy server-action or manually controlled pattern. Reopen this section when new stateful forms are added or discovered.

## Forms that need stronger shared components first

These areas should not be migrated by copy-pasting many local `FormField` blocks. Add or improve shared adapters first:

- Weekly availability uses `TimeRangeFormFields`; date exceptions now use `useFieldArray` with shared date, select, input and textarea adapters.
- Course offers now use `useFieldArray` with shared input, select and checkbox adapters for dynamic extras.
- Course readiness now uses `CheckboxFormField`; add a dedicated checklist field group only when another feature needs the same grouped layout.
- File/document forms should use `FileFormField` with a shared Zod upload schema instead of local file input wiring.
- Masked or normalized text fields should use `InputFormField.formatValue` before introducing one-off `FormField` render blocks.
- Profile personal data now uses React Hook Form for edit mode and a local read-only display wrapper for non-editable rows. Extract that read-only wrapper to `src/components/form-fields` only after another feature needs the same pattern.
- Toggle-style boolean fields that should look like switches should use `SwitchFormField`; use `CheckboxFormField` when native `FormData` needs explicit `true`/`false` serialization.

## Recommended migration order

1. Keep new forms on React Hook Form, shadcn `Form`, Zod schemas and shared adapters from the start.
2. Keep dynamic collections on React Hook Form field arrays instead of local row state plus JSON hidden fields.
3. Reopen the multi-step/stateful list above whenever a form cannot yet use existing shared adapters cleanly.

Each migration patch should update this audit, reuse `src/components/form-fields`, avoid native `<select>` and `input type="date"`, and keep Zod schemas on the v4 API.
