# School students

The school students module lets authorized staff browse enrolled students, inspect a student's course state and update the course-readiness checklist.

The student area lives under:

```text
/szkoly/[uuid]/kursanci
/szkoly/[uuid]/kursanci/oczekujacy
/szkoly/[uuid]/kursanci/dokumenty
/szkoly/[uuid]/kursanci/egzaminy
/szkoly/[uuid]/kursanci/[courseuuid]
```

The top-level students area uses a route-backed `TabNav`. The default tab is the active student list. `Kolejka do instruktora`, `Dokumenty` and `Egzaminy` are shown only when the employee has enough permissions. Documents and exams intentionally stay inside the `Kursanci` area instead of living as standalone school root routes.

Implementation files:

```text
src/app/(dashboard)/szkoly/[uuid]/kursanci/page.tsx
src/app/(dashboard)/szkoly/[uuid]/kursanci/oczekujacy/page.tsx
src/app/(dashboard)/szkoly/[uuid]/kursanci/dokumenty/page.tsx
src/app/(dashboard)/szkoly/[uuid]/kursanci/egzaminy/page.tsx
src/app/(dashboard)/szkoly/[uuid]/kursanci/[courseuuid]/page.tsx
src/app/(dashboard)/szkoly/[uuid]/kursanci/components
src/app/(dashboard)/szkoly/[uuid]/kursanci/lib
src/components/course-readiness
src/lib/course-readiness
```

## Access rules

The list and details pages require the `studentView` permission group. The waiting instructor queue requires `studentManage`, so employees with read-only student access still see the `Kursanci` area but do not see the queue tab and cannot open its URL directly. The documents tab requires `documentView`, while the exams tab requires `examView`. The dashboard `Kursanci` card is visible when the employee can open at least one of those student-related tabs.

Checklist updates and document uploads from the student details page are available only when the access helper exposes `canManageStudents`.

Permission groups are resolved in:

```text
src/lib/work-permissions/access.ts
src/app/(dashboard)/szkoly/[uuid]/lib/access.ts
```

`studentView` is satisfied by one of:

```text
canViewStudents
canManageStudents
```

`studentManage` is satisfied by:

```text
canManageStudents
```

`documentView` and `examView` also include student permissions, so student managers can work with formalities and exams without separate document or exam-only flags.

## Student list

The students page loads school access, students and license categories.

Backend endpoint:

```text
GET /api/v1/schools/memberships/{school_uuid}/students/
```

Frontend query params are loaded in `lib/searchParams.ts` and mapped in `lib/api.ts`.

Supported filters:

```text
szukaj       -> search
kategoria    -> category
status       -> status
instruktor   -> instructor
platnosc     -> paymentStatus
postep       -> progress
sortowanie   -> sortBy
page/pageSize -> limit/offset
```

Filter option lists live in `lib/constants.ts`:

```text
studentStatusOptions
studentInstructorOptions
studentPaymentOptions
studentProgressOptions
studentSortOptions
```

License category options come from the backend category API, not local fixtures.

The list response is validated by `rawSchoolStudentsResponseSchema`:

```ts
{
    items: SchoolStudent[];
    totalCount: number;
}
```

`StudentsSummaryCards` renders high-level counters from the current page payload and `StudentsList` renders URL-backed filters, `StaticTable` columns and shared pagination.

## Waiting instructor queue

The waiting queue page lives under:

```text
/szkoly/{school_uuid}/kursanci/oczekujacy
```

Backend endpoint:

```text
GET /api/v1/schools/memberships/{school_uuid}/students/waiting-instructor/
```

The page is rendered as the `Kolejka do instruktora` tab inside the students area and shows active course enrollments without a factual assigned instructor. Each row includes the student, category, waiting days, estimated wait label, queue position, preferred instructor, formalities summary, payment status, active instructor proposal if present and a link to the `Instruktor` tab on the student card. The route uses shared pagination params and validates the response with `rawSchoolWaitingInstructorStudentsResponseSchema`.

## Student course card data

A list item contains the course enrollment summary, not just the user profile:

```text
uuid
studentUuid
firstName
lastName
fullName
email
phoneNumber
category
courseLabel
status
startedAt
lastLessonAt
nextLessonAt
instructor
totalPrice
progress
payment
lessons
```

`uuid` is the course/enrollment identifier used by the details route. `studentUuid` identifies the user.

Student status values:

```text
ACTIVE
SUSPENDED
INACTIVE
```

Payment status values:

```text
SUCCEEDED
FAILED
MISSING
```

Progress is grouped into:

```text
theory
firstAid
practice
```

Each progress section contains `done` and `required` values. `lib/utils.ts` centralizes percentage and `done/required` formatting for the module.

## Student details

The details page is split into route-backed tabs. The base route redirects to the summary tab:

```text
/szkoly/{school_uuid}/kursanci/{course_uuid}/podsumowanie
/szkoly/{school_uuid}/kursanci/{course_uuid}/instruktor
/szkoly/{school_uuid}/kursanci/{course_uuid}/lekcje
/szkoly/{school_uuid}/kursanci/{course_uuid}/formalnosci
/szkoly/{school_uuid}/kursanci/{course_uuid}/historia
```

A compact `StudentDetailsSummaryCard` stays above the tabs and shows the core identity/contact data: full name, course category, status, payment status, email, phone number, instructor and nearest lesson. The tab content still reads the student course details and course-readiness checklist in parallel.

Backend endpoints:

```text
GET /api/v1/schools/memberships/{school_uuid}/students/{course_uuid}/
GET /api/v1/schools/memberships/{school_uuid}/students/{course_uuid}/readiness/
```

`403` and `404` responses return `null` and render `notFound()`.

The details payload extends the list item with:

```text
documents
payments
recentLessons
exams
schoolNotes
instructorAssignmentHistory
instructorAssignmentProposals
risks
timeline
waitEstimate
practiceBalance
```

`StudentCourseDetails` is a composition component. It keeps the page-level layout and delegates detail sections to focused cards grouped by tab:

- `podsumowanie`: `StudentCourseOverviewTiles`, `StudentCourseProgressCard`, `StudentRisksCard` and `StudentNotesCard`,
- `instruktor`: `StudentInstructorCard` with current assignment, wait estimate, proposals, history and assignment forms,
- `lekcje`: `StudentLessonSummaryCard`, `StudentPracticeBalanceCard` and `StudentCourseRecentLessonsCard`,
- `formalnosci`: `CourseReadinessCard`, `StudentCourseDocumentsCard`, `StudentCoursePaymentsCard` and `StudentCourseExamsCard`,
- `historia`: `StudentTimelineCard` for the operational timeline built from course, payment, instructor, document, lesson and exam events.

Keep new student-detail sections in separate cards and attach them to the relevant tab instead of growing a single long scroll page. `StudentCourseDetails` should only orchestrate data flow, tabs and layout. Section-level empty lists such as documents, payments, exams and recent lessons should render the shared `EmptyState` with the `inline` variant instead of ad-hoc muted paragraphs.

The `risks` section is a read model only. It should not persist separate risk rows until there is a task/owner workflow. Current risks are derived from the same payload that powers the course card and should stay synchronized with backend rules rather than being recalculated in React.

The student lesson card can open the shared `LessonScheduleDialog` when the staff member can manage lessons. The card narrows scheduling options to the current course enrollment and category, defaults the instructor to the currently assigned instructor when possible, and still lets backend scheduling validation reject conflicts. The same dialog captures lesson topic, start location and an optional pickup/access note. This keeps student-context scheduling consistent with the main lessons module instead of introducing a second scheduling flow.

`StudentPracticeBalanceCard` renders backend `practiceBalance`. It shows course-required, completed, scheduled, cancelled and remaining practice units, plus active additional driving-hour balances for the same category. `lateCancellationLostUnits` is displayed but remains `0` until the late-cancellation policy starts marking lost units.

Documents reuse schemas from `src/lib/course-readiness/schemas.ts` and render workflow statuses through `DocumentStatusBadge`, exams reuse `src/lib/course-exams/schemas.ts` and `ExamStatusBadge`, and lessons reuse `src/lib/lesson/schemas.ts` with `LessonStatusBadge`. The status labels and variants for those badges stay centralized in `src/lib/status/*`.

## Course readiness checklist

The details page binds the checklist action with `schoolUuid` and `courseUuid`:

```text
updateStudentReadiness.bind(null, uuid, courseuuid)
```

Mutation endpoint:

```text
PATCH /api/v1/schools/memberships/{school_uuid}/students/{course_uuid}/readiness/
```

The form payload is validated with `courseReadinessUpdateSchema` and currently contains:

```text
pkkNumber
notes
pkkCompleted
medicalCertificateCompleted
guardianConsentCompleted
psychologicalCertificateCompleted
theoryCompleted
theoryPassedInWord
firstAidCompleted
internalExamRequired
internalTheoryExamPassed
internalPracticalExamPassed
```

Successful updates revalidate:

```text
/szkoly/{schoolUuid}
/szkoly/{schoolUuid}/kursanci
/szkoly/{schoolUuid}/kursanci/{courseUuid}
```

The checklist should remain the single staff-facing place for manual readiness overrides. Derived readiness signals should stay in the shared readiness schema and card components.

## Document upload from student details

When the current user can manage students, the details page passes `uploadSchoolCourseDocument` to `StudentCourseDetails`.

The upload action belongs to the `Kursanci > Dokumenty` tab and uses the membership-scoped document upload endpoint. The student details page only exposes the upload entry point in course context.

See also:

```text
docs/course-documents.md
```

## Relationship with lessons, exams and payments

The student details page is an aggregate view. It displays related records but does not own most of their mutations:

- lesson scheduling and completion belong to the lessons module,
- exam creation/editing belongs to the `Kursanci > Egzaminy` tab,
- document verification belongs to the `Kursanci > Dokumenty` tab,
- payment records belong to the finance/payment flow.

Keep write actions in the owning modules and revalidate the student details page when those writes affect the course overview.

## Maintenance rules

- Keep student endpoint builders in `src/server/api-paths/schools.ts`.
- Keep list filters URL-backed and paginated.
- Keep license category filters backend-backed.
- Keep course-readiness schemas shared between list/detail UI and server actions.
- Do not add student-detail mutations for records owned by lessons, exams, documents or payments unless the backend exposes a dedicated student-context endpoint.

## Kolejka preferowanego instruktora

Widok `/szkoly/{schoolUuid}/kursanci/oczekujacy/instruktorzy/{instructorUuid}` pokazuje kursantów oczekujących na konkretnego preferowanego instruktora. Jest dostępny z ogólnej kolejki do instruktora oraz z zakładki `Instruktor` na karcie kursanta, jeśli kursant wskazał preferencję i nadal nie ma faktycznie przypisanego instruktora. Widok działa wewnątrz obszaru `Kursanci`, używa tych samych zakładek, wspólnych metryk, tabeli oraz paginacji co kolejka ogólna, ale pobiera dane z endpointu preferowanego instruktora i pokazuje kontekst wybranego instruktora nad tabelą.

## Tematy jazd na karcie kursanta

Zakładka `Lekcje` pokazuje przy ostatnich i najbliższych jazdach etykietę tematu zwracaną przez backend w polu `topicLabel`. Ten sam temat można ustawić podczas planowania albo przełożenia jazdy w dialogu lekcji. Zakończone jazdy mogą dodatkowo pokazywać `completionNote`, czyli notatkę po jeździe wpisaną w dialogu `Zakończ`. Jazdy oznaczone jako `no_show` pokazują notatkę `noShowNote`, a karta salda godzin pokazuje `noShowUnits` jako osobną metrykę nieobecności.

## Nieobecność kursanta na jeździe

Lista lekcji obsługuje akcję `Nieobecność` dla zaplanowanych jazd, które mogą zostać zamknięte bez zwiększania postępu praktyki. Dialog przyjmuje opcjonalną notatkę, a po zapisaniu lekcja otrzymuje status `no_show`. Status jest obsługiwany przez wspólny badge, widoczny w przeszłych lekcjach, zakładce `Lekcje` na karcie kursanta oraz w metryce `Nieobecności` w saldzie godzin.
