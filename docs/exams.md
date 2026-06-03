# Course exams

The exams module tracks internal school exams and WORD/state exam dates and results. There is no integration with WORD yet, so school staff manage only internal exams from school membership endpoints.

## Model

Exams are represented by `CourseExam` and belong to a `CourseEnrollment`.

## Exam kinds

- `INTERNAL` — internal school exam.
- `STATE` — WORD/state exam entered by the student, Django admin or a future WORD integration.

## Exam types

- `THEORY` — theoretical exam.
- `PRACTICAL` — practical exam.

## Statuses

- `SCHEDULED` — planned exam.
- `PASSED` — passed exam.
- `FAILED` — failed exam.
- `CANCELLED` — cancelled exam.

## Result fields

Theory exams can store points. Practical exams can store pass/fail data and a note or reason.

## Student permissions

Students can add and update their own WORD/state exam dates for their courses. They cannot create internal exams for themselves.

## School permissions

School staff with exam permissions can manage internal exams for school enrollments. WORD/state exams remain visible in school lists, but school membership endpoints do not create or update them.

Relevant permissions:

- `canViewExams`,
- `canManageExams`.

## Readiness synchronization

Exam updates synchronize course readiness through `apps/schools/services/readiness.py`:

- passed internal theory exam sets internal theory readiness,
- passed internal practical exam sets internal practical readiness,
- passed WORD theory exam sets WORD theory readiness.

Readiness is derived from all exam attempts for the enrollment. A failed or cancelled later attempt should not erase a previously passed attempt.

## Notifications

Exam date or result changes can create in-app notifications. These are immediate notifications, not scheduled reminders. A future reminder system can add time-based notifications before planned exam dates.
