# Course exams

The course exam module stores manual exam milestones for a course enrollment. It intentionally does not integrate with WORD yet; schools and students can update statuses manually.

## Exam kinds

- `INTERNAL` — internal school exam.
- `STATE` — WORD/state exam date or result entered manually.

## Exam types

- `THEORY` — theoretical exam. Optional result: `theory_points` from 0 to 74.
- `PRACTICAL` — practical exam. Optional result: `practice_passed` and `result_note`.

## Statuses

- `SCHEDULED` — planned exam.
- `PASSED` — passed exam.
- `FAILED` — failed exam.
- `CANCELLED` — cancelled exam.

## Readiness synchronization

Every exam change synchronizes `CourseRequirementStatus` through `apps/schools/services/readiness/exams.py`:

- passed internal theory exam sets `internal_theory_exam_passed`,
- passed internal practical exam sets `internal_practical_exam_passed`,
- passed WORD theory exam sets `theory_passed_in_word`.

The flags are calculated from all exams for the enrollment, so a later failed or cancelled attempt does not erase an earlier passed attempt.

## Notifications

When a date or result is added/changed, the student receives an in-app notification with a link to the course details page. This is not a scheduled reminder engine yet; future work can add background reminders before the exam date.
