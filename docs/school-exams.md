# School exams

The school exams module lets staff list, filter, create and edit course exam records from the school work panel.

The exams tab lives under the `Kursanci` area:

```text
/szkoly/[uuid]/kursanci/egzaminy
```

The implementation is split across:

```text
src/app/(dashboard)/szkoly/[uuid]/kursanci/egzaminy/page.tsx
src/app/(dashboard)/szkoly/[uuid]/kursanci/egzaminy/components
src/app/(dashboard)/szkoly/[uuid]/kursanci/egzaminy/lib
src/lib/course-exams
src/lib/status/exams.ts
```

## Page access and data loading

`page.tsx` checks membership access with the `examView` permission group before rendering the module. The page loads, in parallel:

- paginated course exams for the selected school,
- active school students used by the create/edit dialog,
- license categories used by filters.

The page renders:

- `StudentsAreaShell` with the shared `Kursanci` header, route-backed tabs and a create button for staff allowed to manage exams or students,
- `ExamsSummaryCards` with high-level counters,
- `ExamsSection` with URL-backed filters, responsive list/table rendering and pagination.

## List and summary

`ExamsSummaryCards` reads the list response counters and displays:

- scheduled exams,
- passed exams,
- failed exams,
- upcoming exams.

`ExamsSection` keeps the list interactive on the client. It passes filter transitions to `ExamFilters`, wraps the list in `EntityListContent` and renders shared pagination from the backend `totalCount`.

`ExamsTable` uses two layouts:

- mobile cards on small screens,
- `StaticTable` with columns from `components/columns.tsx` on desktop.

The empty state explains that internal exams appear after staff add them and that WORD entries are read-only tracking data.

## URL filters

`lib/searchParams.ts` defines the URL-backed filter state through the shared pagination loader.

Supported params:

- `szukaj` - student search phrase,
- `kategoria` - license category code,
- `rodzaj` - exam kind, for example internal exam or WORD,
- `typ` - theory or practical exam,
- `status` - scheduled, passed, failed or cancelled,
- `od` - scheduled date range start,
- `do` - scheduled date range end,
- `sortowanie` - `date-asc`, `date-desc` or `student`,
- `page` and `pageSize` - shared pagination state.

`ExamFilters` updates filters through `nuqs` and resets `page` to `0` whenever a filter or sorting option changes. Category options come from backend license categories, while exam kind, type and status options come from `src/lib/course-exams/constants.ts`.

## Exam form

Exams are created and edited in `ExamDialog`, which wraps `ExamForm` in a shadcn dialog. The same form handles create and edit mode.

The form uses:

- `useHookFormActionState` for React Hook Form and server-action submission,
- `courseExamWriteSchema` for shared client/server validation,
- `useFormStateToast` for success and error feedback,
- `router.refresh()` after a successful save,
- `getExamDefaultFormValues()` for create/edit defaults.

The dialog form submits hidden route fields for `schoolUuid`, `examKind` and, in edit mode, `examUuid`. The selected course enrollment is disabled in edit mode, so staff can update the date, status, result and note without moving the exam to another student.

Current form fields:

- student/course enrollment,
- internal exam type: theory or practical,
- scheduled date,
- scheduled time,
- status,
- theory points for theory exams,
- result note.

The form intentionally shows a notice that the school panel manages internal exams. WORD exams remain visible in the list but are not editable through the staff form.

## Statuses and result values

The shared exam schemas live in `src/lib/course-exams/schemas.ts`.

Exam kind:

```text
INTERNAL
STATE
```

Exam type:

```text
THEORY
PRACTICAL
```

Exam status:

```text
SCHEDULED
PASSED
FAILED
CANCELLED
```

User-facing labels and badge variants are centralized in:

```text
src/lib/status/exams.ts
```

`ExamStatusBadge` from `src/components/status` renders those labels through the shared `StatusBadge` component. Route-local exam badge files should only re-export the shared badge when a feature keeps legacy local imports.

Result rendering follows the data available on the exam record:

- theory exams can display `theoryPoints` as points out of 74,
- practical exams can display passed or failed practice result,
- records without a result display an em dash,
- `resultNote` is shown below the result when present.

## Student, instructor and vehicle relationship

The exam record is tied to a course enrollment by `enrollmentUuid`. Through that enrollment the frontend displays the student name, email, course label and license category.

The current school exams UI does not expose instructor or vehicle assignment fields. If the backend derives instructor or vehicle context from the enrollment, that relationship remains outside this form and should be documented when it becomes visible in the frontend.

## API contract

The list fetcher calls the membership-scoped exams endpoint:

```text
GET /api/v1/schools/memberships/{school_uuid}/exams/
```

Frontend query params are mapped to backend query params in `lib/api.ts`:

```ts
{
    search,
    category,
    examKind,
    examType,
    status,
    scheduledFrom,
    scheduledTo,
    sortBy,
    limit,
    offset,
}
```

The response is validated with `rawCourseExamListResponseSchema` and has the shape:

```ts
{
    items: CourseExam[];
    totalCount: number;
    scheduledCount: number;
    passedCount: number;
    failedCount: number;
    upcomingCount: number;
}
```

Create and update actions call the same membership-scoped API resource:

```text
POST /api/v1/schools/memberships/{school_uuid}/exams/
PATCH /api/v1/schools/memberships/{school_uuid}/exams/{exam_uuid}/
```

Payload fields are built from `CourseExamWriteInput`:

```ts
{
    enrollmentUuid,
    examKind,
    examType,
    status,
    scheduledAt,
    theoryPoints,
    practicePassed,
    resultNote,
}
```

The frontend currently validates that the staff form can write only internal exams. `scheduledAt` is assembled from separate date and time controls before the API payload is sent.

## Server actions

`lib/actions.ts` exposes:

```text
createSchoolCourseExam
updateSchoolCourseExam
```

Both actions use `createMutationAction` to share the mutation flow:

1. parse and validate `FormData`,
2. call the API service,
3. check the mutation result,
4. revalidate affected paths,
5. return a standard `FormState` message.

Successful mutations revalidate:

- the school dashboard,
- the school exams page,
- the affected student course details page when the response contains `enrollmentUuid`.

## Maintenance rules

- Keep WORD/state exams visible but read-only in the school panel until a dedicated integration or moderation flow is implemented.
- Keep labels, options and badge variants in `src/lib/course-exams/constants.ts` and `src/lib/status/exams.ts` instead of duplicating mappings in table columns or forms.
- Keep date and time as separate form controls, and let the schema build `scheduledAt` so validation stays shared between client and server action.
- Keep list filters URL-backed and reset pagination on filter changes.
- If instructor or vehicle data becomes visible on exam records, add it to this document and keep it separate from the internal-exam write form unless staff can actually edit those relations.
