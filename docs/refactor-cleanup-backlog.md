# Refactor, cleanup and UI/UX backlog

This is a temporary tracker for the current frontend cleanup pass. Keep it focused on refactors, code readability, responsiveness, UI/UX polish and removal of technical user-facing copy.

When an item is fully completed, remove it from this file in the same patch. Do not move completed items to a done section. When the list becomes empty, delete this file.

## Driver Zone domain layer

- Review `src/app/(dashboard)/strefa-kierowcy/lib/schemas/enums.ts` and split it if new Driver Zone enums keep accumulating in one file.
- Review `src/app/(dashboard)/strefa-kierowcy/lib/schemas/jobOfferSubmission.ts` after the next job-offer changes; split field groups if the form grows again.
- Keep the existing explicit barrel-export rule intact for Driver Zone `lib/*` modules; do not reintroduce `export *` while adding new submodules.

## Driver Zone UI

- Review `src/app/(dashboard)/strefa-kierowcy/components/DriverZoneFilters.tsx` and `components/filters/DriverZoneSheetFilters.tsx`; split remaining large filter groups if more filters are added.
- Review `src/app/(dashboard)/strefa-kierowcy/components/post-card/DriverZonePostCardMetaList.tsx` and move repeated metadata rows into smaller components if the job-offer metadata list grows.
- Review `src/app/(dashboard)/strefa-kierowcy/components/post-details/DriverZonePostResourceBox.tsx` and structured details components for clearer mobile spacing around long links, author names and resource summaries.
- Review `src/app/(dashboard)/strefa-kierowcy/components/driver-zone-tools/data.ts`; split static tool data from UI copy if the tools section grows.
- Manually test the Driver Zone hub, list pages, post cards, post details, comparison table and submission forms on mobile widths after each visible UI refactor.

## Payments

- Review `src/app/(dashboard)/platnosci/[sessionUuid]/components/PaymentStatusOverview.tsx`; split the status hero, amount summary and transaction summary if the page gains more payment states.
- Review `src/components/payments/PaymentCheckoutButton.tsx`; move any newly added checkout concerns into `components/payments/checkout-button/*` instead of growing the orchestration component.
- Review `src/app/(dashboard)/platnosci/operacje/page.tsx`; split the operational monitoring page into summary, sections and empty/error states if it grows during staff tooling work.
- Review profile payment history copy and decide whether values such as Drively commission and operator fee should remain visible to ordinary users or only to staff/school-facing views.
- Replace remaining technical payment copy with user-facing language, especially wording around operator events, payment confirmations, refunds and support decisions.
- Manually test the payment status page, profile payment tab, course checkout and promotion-code flows on mobile widths.

## Auth and account UI

- Remove or hide user-facing developer/debug copy from `src/app/(auth)/zapomnialem-hasla/page.tsx`, especially text about debug backend mode.
- Review `src/app/(dashboard)/profil/akcje/components/DeleteAccountCard.tsx`; split confirmation, consequences and submit handling if account-deletion copy or policy logic grows.

## School panel filters and forms

- Refactor `src/app/(dashboard)/wyszukiwarka/szkoly/components/SchoolAdvancedFilters.tsx` toward the current pattern: search and key filters inline, secondary filters in a sheet, clear active-filter affordances.
- Review school panel filters for students, staff, finances and exams; align them with the same responsive filter pattern where practical.
- Split `src/app/(dashboard)/szkoly/[uuid]/pojazdy/components/VehicleDialog.tsx` into dialog shell, form fields, defaults and payload helpers.
- Split `src/app/(dashboard)/szkoly/[uuid]/dostepnosc/components/AvailabilityDateExceptionsEditor.tsx` into exception row, list and date helper modules.
- Split `src/app/(dashboard)/szkoly/[uuid]/ustawienia/components/SchoolDataSettingsForm.tsx` into public data, contact and links sections.
- Split `src/app/(dashboard)/szkoly/[uuid]/ustawienia/components/SchoolOrganizationSettingsForm.tsx` into organization metadata and editable settings sections.
- Split `src/app/(dashboard)/szkoly/[uuid]/ogloszenia/components/AnnouncementsDialogsController.tsx` so dialog orchestration is separated from announcement form rendering.
- Review `src/app/(dashboard)/szkoly/[uuid]/ogloszenia/lib/actions.ts`; extract repeated payload parsing, revalidation and backend error mapping if more announcement actions are added.
- Review school finance and settlement copy so school users see business-facing language rather than implementation details about payment operators.
- Manually test school panel tables and dense cards on mobile/tablet widths, especially finances, exams, students, staff and vehicles.

## Theory learning

- Split `src/app/(dashboard)/teoria/egzamin-probny/hooks/useExamSession.ts` into timer, answer management and question-navigation helpers.
- Split `src/app/(dashboard)/teoria/components/TheoryPracticeResultSummary.tsx` into focused result cards and section components.
- Review `src/app/(dashboard)/teoria/components/payments/TheoryAccessCard.tsx`; split access state, plan list and checkout CTA if theory monetization grows.
- Manually test theory practice and trial-exam flows on mobile widths, including long question text and answer explanations.

## Notifications and shared UI

- Review `src/app/(dashboard)/powiadomienia/components/NotificationsList.tsx` and `src/app/(dashboard)/powiadomienia/lib/utils.ts`; split list state, grouping and formatting helpers if notification types grow.
- Review `src/components/course-readiness/CourseReadinessCard.tsx`; split readiness metrics and recommendations if the course-readiness feature grows.
- Review shared components above roughly 180 lines before adding new behavior to them, especially `NoticeBox`, `SelectCard`, `StaticTable`, `MultiSelect`, `InputGroup` and local shadcn wrappers.
- Keep shared UI primitives generic; move domain copy and domain decisions back to route-level or domain-level components.

## Project rules to keep enforcing

- Keep barrel files explicit. Do not use `export *` or `export type *` in project files.
- Use only `font-normal` and `font-bold` unless a third-party button has a documented brand requirement.
- Do not add compatibility-only code paths when a single current implementation is enough.
- Update the relevant domain documentation in the same patch as every refactor that changes structure, behavior, UI copy or responsive layout.
- Expand seed/demo data only when a change introduces or materially changes user-visible states that need manual testing or presentation coverage.
