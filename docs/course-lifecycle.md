# Course lifecycle

This document describes the intended course flow for a student in Drively.

## Current assumption: enrollment after payment

A `CourseEnrollment` is created only after the course has been paid for. This means a student should not be enrolled in a course without a successful initial payment.

Because of this assumption, payment status is not currently part of course readiness calculation. Finance views can still show payments and summaries, but readiness should focus on course requirements after enrollment.

## Lifecycle overview

```text
course offer -> payment -> enrollment -> documents -> lessons -> internal exams -> WORD exams
```

## Step 1: Course offer

A school publishes course offers for license categories. Offers define visible course metadata such as category, course name, base price, theory hours, and practice hours.

## Step 2: Payment

The student pays for the selected course. On successful payment, the application creates the enrollment and connects the normalized payment record to it.

Payment processing goes through the provider abstraction described in [Payments](payments.md). The current provider is `DEMO`, while future work may add external payment sessions, webhooks, installments, invoices, and payment schedules. Until then, enrollment implies the required initial payment exists.

## Step 3: Enrollment

`CourseEnrollment` represents the student's course at a given school and category. It is the main aggregate used by documents, lessons, payments, exams, readiness and the school-panel operational timeline.

Important enrollment-related data:

- selected license category,
- course label,
- status,
- start date,
- price,
- next and last lesson timestamps.

The school student detail API also exposes `timeline`, `risks` and `waitEstimate` read models. `timeline` is built from existing enrollment, payment, instructor-assignment history, document, lesson and exam rows. `risks` derives current operational warnings from instructor assignment, pending instructor proposals, required documents, payment status, lessons and upcoming practical exams. `waitEstimate` gives the office an informational queue label for students waiting for a preferred instructor, including queue position and waiting-student counts. These read models avoid separate event tables for now and give the office a fuller course card without duplicating domain state.

The school panel also exposes a waiting-instructor read model at `GET /api/v1/schools/memberships/{school_uuid}/students/waiting-instructor/`. It lists active enrollments without factual instructor assignment, together with waiting days, preferred instructor, formalities summary, payment status and active instructor proposal context. This is intentionally a read model over existing enrollment/proposal/document rows, not a separate queue table yet.

## Step 4: Documents

After enrollment, the school tracks candidate documents:

- PKK,
- medical certificate,
- guardian consent for minors,
- psychological certificate for categories that require it.

Accepted documents synchronize readiness flags through the readiness service.

## Step 5: Lessons

Driving lessons are scheduled against enrollment, school, category, instructor, optionally a vehicle and an optional start location. Planning should respect:

- instructor availability,
- school availability,
- instructor conflicts,
- vehicle conflicts,
- active vehicle status.

Lesson scheduling can include `start_location` and `start_location_note`, which are returned by the lesson serializer, visible in the school panel and included in the student timeline. The fields are intentionally text-based for now; saved school pickup points, geocoding and travel-time calculations can be added later.

Lesson completion stores the user who marked the lesson as completed, the completion timestamp and an optional `completion_note`. Completed course lessons update practice progress, `last_lesson_at` and the next scheduled lesson pointer. Completion notes are returned by the lesson serializer and included in the school student timeline. Hour totals may become part of stricter readiness rules in future work.

## Step 6: Internal exams

The school can track internal theory and practical exams. Passed internal exams synchronize readiness flags:

- internal theory passed,
- internal practical passed.

## Step 7: WORD exams

Students can manually enter planned WORD exam dates for their own courses. Schools can track WORD entries in read-only lists, but they do not create or update WORD exams from the school panel. Until a dedicated integration or examiner panel exists, finished practical WORD results come from Django admin or future official integrations.

Supported statuses remain:

- scheduled,
- passed,
- failed,
- cancelled.

There is no WORD integration yet.

## Readiness responsibility

Course readiness is centralized in `apps/schools/services/readiness/`. New modules that influence readiness should synchronize through this service package rather than setting requirement flags directly.

The readiness package is split by responsibility:

- `requirements.py` calculates required documents and license-category requirements,
- `documents.py` creates required document rows and synchronizes readiness flags from document statuses,
- `exams.py` synchronizes readiness flags from internal and WORD exam records,
- `manual.py` applies school-staff checklist overrides,
- `payload.py` builds the API payload consumed by student and school-panel readiness screens.

## Demo lifecycle seed

`seed_demo_data` creates a local AUTOWERA workflow that covers the main course states without generating public reviews or synthetic pass-rate history for the real school:

- `new@drively.com` stays empty and has no enrollment,
- `student@drively.com` has an active kat. B course in progress, a pending lesson proposal, a guaranteed self-service booking slot and a historical completed kat. A course,
- `enrolled@drively.com` has a first kat. B enrollment with the first lesson planned and a failed demo payment to exercise finance/error states,
- `paperwork@drively.com` has a kat. B automat enrollment blocked on missing PKK and medical certificate,
- `exam-ready@drively.com` has completed theory, first aid, practice and internal readiness flags,
- `failed-exam@drively.com` has an active extended kat. B course with a 10-hour refresher package,
- `passed@drively.com` has a completed inactive kat. B course.

The same demo seed now creates document rows across all document statuses, concrete internal/WORD exam rows and an active lesson proposal for demo enrollments. These rows drive readiness states for the demo students only and do not update the public `pass_rate` of the real AUTOWERA profile.

## Saldo godzin na karcie kursanta

Szczegóły kursanta w panelu szkoły zwracają pole `practiceBalance`. Jest to read model budowany z kursu, lekcji i aktywnych sald jazd dodatkowych kursanta. Pierwsza wersja zawiera wymagane godziny praktyki, godziny zrealizowane według `CourseEnrollment.practice_done`, godziny zaplanowane, odwołane, nieobecności kursanta, pozostałe przed i po uwzględnieniu planu oraz aktywne pakiety jazd dodatkowych dla tej samej kategorii. Pole `lateCancellationLostUnits` ma obecnie wartość `0`, bo pełna polityka późnych odwołań nie została jeszcze wdrożona.

Widok kursanta (`GET /api/v1/schools/my-courses/{course_uuid}/`) zwraca lżejszą wersję tego rozliczenia w `progress.practice`. Obok `done` (zrealizowane) i `required` (limit kursu) dochodzą dwa pola: `used` to godziny bezpowrotnie wykorzystane (`practice_done` + nieobecności; zwykłe odwołania zwalniają godzinę i nie są tu liczone), a `reserved` to godziny zaplanowane lub zaproponowane na przyszłość (`get_scheduled_course_practice_units`). Frontend pokazuje je na karcie postępu jako `wykorzystane / wykorzystane+zarezerwowane / limit` z ikoną „i" wyjaśniającą poszczególne liczby. Pomocniki `get_used_course_practice_units` i `get_scheduled_course_practice_units` żyją w `apps/schools/services/lessons.py`, więc to samo rozliczenie zasila kalendarz kursanta i kartę postępu bez duplikacji logiki.


### Tematy jazd

Lekcja jazdy przechowuje temat w polu `DrivingLesson.topic`. Pierwszy zestaw tematów obejmuje praktykę ogólną, plac manewrowy, parkowanie, ruch miejski, trasy egzaminacyjne, jazdę nocną, egzamin wewnętrzny, jazdę doszkalającą i temat własny. Temat jest zwracany w serializerze lekcji jako `topic` oraz `topicLabel`, trafia do osi czasu kursanta i jest uzupełniany w seedzie demo. Demo seed uzupełnia też przykładowe notatki po wybranych zakończonych jazdach, scenariusz nieobecności kursanta na jeździe oraz lokalizacje startu wybranych jazd.


### Nieobecność kursanta na jeździe

Zaplanowaną lekcję można oznaczyć jako `NO_SHOW` przez endpoint `POST /api/v1/schools/memberships/{school_uuid}/lessons/{lesson_uuid}/no-show/`. Backend zapisuje `no_show_note`, `no_show_marked_by` i `no_show_marked_at`, aktualizuje najbliższą lekcję kursanta, wysyła powiadomienie systemowe i zwraca te pola w serializerze lekcji. Nieobecność nie zwiększa `practice_done` i jest widoczna w osi czasu, ryzykach oraz `practiceBalance.noShowUnits`.
