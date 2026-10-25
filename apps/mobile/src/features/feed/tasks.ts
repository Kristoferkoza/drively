import { type MyCourse } from '@/features/courses/api';
import {
    AWAITING_LESSON_ENTRY_DESCRIPTION,
    AWAITING_LESSON_ENTRY_LABEL,
    formatLessonWhen,
} from '@/features/courses/nextLesson';
import {
    outstandingDocuments,
    type CourseReadiness,
} from '@/features/courses/readiness';
import { type TheorySummary } from '@/features/theory/api';
import { examResumeHref, examResumeLabel } from '@/features/theory/examResume';
import { formatDate } from '@/lib/date';
import { formatPlnAmount } from '@/lib/money';
import { plural } from '@/lib/plural';
import { courseRoutes, tabRoutes } from '@/lib/routes';

// The same four tones the design system uses elsewhere, so a row here means the
// same thing as a badge on a course screen.
type FeedTaskTone = 'primary' | 'warning' | 'info' | 'success';

interface FeedTaskAction {
    label: string;
    href: string;
}

export interface FeedTask {
    id: string;
    tone: FeedTaskTone;
    title: string;
    meta: string;
    /** Where the row goes when tapped. Absent when nothing is asked. */
    action?: FeedTaskAction;
    /** Nothing to do here; shown quietly so progress is visible too. */
    settled?: boolean;
}

export interface FeedInput {
    course: MyCourse | null;
    theory: TheorySummary | null;
    /** The category `theory` was read for; a resume link needs it. */
    licenseCategory?: string;
    readiness: CourseReadiness | null;
}

// Everything here is derived from responses the app already fetches: there is no
// feed endpoint, and inventing one would put a second opinion about priority on the
// server. A rule that cannot be answered from the data at hand is absent, not guessed.
export function buildFeedTasks({
    course,
    theory,
    licenseCategory,
    readiness,
}: FeedInput): FeedTask[] {
    const tasks: FeedTask[] = [];

    // 0. A mock exam under way runs out in minutes, sooner than anything below,
    //    and belongs to the learner rather than to a course, so it leads either way.
    const exam = theory?.inProgressExam;
    if (exam && licenseCategory) {
        tasks.push({
            id: 'exam-in-progress',
            tone: 'warning',
            title: examResumeLabel(exam),
            meta: 'Egzamin próbny trwa, a czas biegnie także wtedy, gdy aplikacja jest zamknięta.',
            action: {
                label: 'Wróć do egzaminu',
                href: examResumeHref(licenseCategory, exam),
            },
        });
    }

    if (!course) return tasks;

    const lesson = course.nextLesson;

    // 1. A proposal blocks the instructor, the vehicle and the learner's hours,
    //    and expires on its own.
    if (lesson && lesson.status === 'proposed') {
        tasks.push({
            id: 'lesson-proposal',
            tone: 'warning',
            title: 'Szkoła proponuje termin jazdy',
            meta: [
                formatLessonWhen(lesson),
                lesson.instructorName,
                lesson.startLocation,
            ]
                .filter(Boolean)
                .join(' · '),
            action: {
                label: 'Odpowiedz na propozycję',
                href: courseRoutes.lessons.format({ uuid: course.uuid }),
            },
        });
    }

    // 2. A confirmed lesson that already ended is not ahead any more: it waits for
    //    its entry, and the learner hears what happens to it.
    if (
        lesson &&
        lesson.status === 'scheduled' &&
        course.nextLessonAwaitingSchoolConfirmation
    ) {
        tasks.push({
            id: 'lesson-awaiting-entry',
            tone: 'info',
            title: `${AWAITING_LESSON_ENTRY_LABEL}: ${formatLessonWhen(lesson)}`,
            meta: AWAITING_LESSON_ENTRY_DESCRIPTION,
            action: {
                label: 'Szczegóły jazdy',
                href: courseRoutes.lessons.format({ uuid: course.uuid }),
            },
        });
    } else if (lesson && lesson.status === 'scheduled') {
        // The next confirmed lesson: the one thing a learner opens the app for.
        tasks.push({
            id: 'next-lesson',
            tone: 'primary',
            title: `Najbliższa jazda: ${formatLessonWhen(lesson)}`,
            meta: [lesson.instructorName, lesson.startLocation]
                .filter(Boolean)
                .join(' · '),
            action: {
                label: 'Szczegóły jazdy',
                href: courseRoutes.lessons.format({ uuid: course.uuid }),
            },
        });
    }

    // 3. Money. A failed payment is louder than an unpaid one: the learner
    //    already tried and believes it went through.
    if (course.payment?.status === 'FAILED') {
        tasks.push({
            id: 'payment-failed',
            tone: 'warning',
            title: 'Płatność za kurs nie doszła do skutku',
            meta: 'Spróbuj ponownie albo skontaktuj się ze szkołą.',
            action: {
                label: 'Zobacz kurs',
                href: courseRoutes.detail.format({ uuid: course.uuid }),
            },
        });
    }
    // An overdue instalment names the date and the sum, so it replaces the vaguer "waits for payment".
    const [oldestOverdue] = (course.installments?.installments ?? [])
        .filter((installment) => installment.isOverdue)
        .map((installment) => installment.dueOn)
        .sort((a, b) => a.localeCompare(b));
    if (oldestOverdue && course.installments) {
        tasks.push({
            id: 'installment-overdue',
            tone: 'warning',
            title: 'Opłać zaległą ratę',
            meta: `Termin minął ${formatDate(oldestOverdue)}. Do zapłaty szkole: ${formatPlnAmount(course.installments.overdueAmount, 'PLN')}.`,
            action: {
                label: 'Zobacz kurs',
                href: courseRoutes.detail.format({ uuid: course.uuid }),
            },
        });
    } else if (!course.payment) {
        tasks.push({
            id: 'payment-missing',
            tone: 'warning',
            title: 'Kurs czeka na opłatę',
            meta: 'Do czasu opłacenia szkoła może wstrzymać zapisy na jazdy.',
            action: {
                label: 'Zobacz kurs',
                href: courseRoutes.detail.format({ uuid: course.uuid }),
            },
        });
    }

    // 4. Paperwork. It is the learner's move and it blocks the exam, so it
    //    stands above things nobody expects them to do anything about.
    const outstanding = readiness
        ? outstandingDocuments(readiness.documents)
        : [];
    const [first] = outstanding;
    if (first) {
        tasks.push({
            id: 'documents-outstanding',
            tone: 'warning',
            // Phrased without a verb on purpose: Polish agrees the verb with
            // the count too ("2 dokumenty czekają" but "5 dokumentów czeka"),
            // and a noun phrase is correct for every number.
            title:
                outstanding.length === 1
                    ? `Dostarcz dokument: ${first.typeLabel}`
                    : `Do dostarczenia: ${outstanding.length} ${plural(
                          outstanding.length,
                          'dokument',
                          'dokumenty',
                          'dokumentów',
                      )}`,
            // A single outstanding document is named in the title, so the line
            // below carries the school's reason instead - the only sentence
            // that says what to fix.
            meta:
                outstanding.length === 1
                    ? first.note ||
                      'Szkoła czeka na ten dokument, żeby domknąć formalności.'
                    : outstanding
                          .map((document) => document.typeLabel)
                          .join(' · '),
            action: {
                label: 'Otwórz formalności',
                href: courseRoutes.formalities.format({ uuid: course.uuid }),
            },
        });
    } else if (readiness && readiness.documents.some((doc) => doc.required)) {
        tasks.push({
            id: 'documents-settled',
            tone: 'success',
            title: 'Formalności po Twojej stronie zamknięte',
            meta: 'Wszystkie wymagane dokumenty są u szkoły.',
            settled: true,
        });
    }

    // 5. Nobody teaches this course yet, so no lesson can be booked at all.
    if (course.instructor && !course.instructor.assigned) {
        tasks.push({
            id: 'instructor-missing',
            tone: 'info',
            title: 'Czekasz na przydzielenie instruktora',
            meta: 'Bez instruktora nie umówisz jazdy. Szkoła robi to po swojej stronie.',
            action: {
                label: 'Napisz do szkoły',
                href: courseRoutes.messages.format({ uuid: course.uuid }),
            },
        });
    }

    // 5. Theory: the part the learner can move on their own, any time.
    const theoryProgress = course.progress.theory;
    if (theoryProgress && theoryProgress.done < theoryProgress.required) {
        tasks.push({
            id: 'theory-open',
            tone: 'info',
            title: 'Teoria czeka na dokończenie',
            meta: theory
                ? `${theoryProgress.done} z ${theoryProgress.required} godzin · skuteczność testów ${theory.accuracy}%`
                : `${theoryProgress.done} z ${theoryProgress.required} godzin`,
            action: {
                label: 'Ucz się teorii',
                href: tabRoutes.theory.format(),
            },
        });
    } else if (theoryProgress && theoryProgress.required > 0) {
        tasks.push({
            id: 'theory-done',
            tone: 'success',
            title: 'Teoria zaliczona',
            meta: 'Nic tu nie musisz robić.',
            settled: true,
        });
    }

    return tasks;
}

// Composed from what this person has, not from what they are called: the section's
// empty state is a prompt for a prospective learner and stops being true the moment
// somebody is active staff at a school with no course of their own.
export function showsCourseFeed({
    isStaff,
    hasCourse,
}: {
    isStaff: boolean;
    hasCourse: boolean;
}): boolean {
    return hasCourse || !isStaff;
}

/** On now, as opposed to finished, cancelled or on hold. */
const activeCourses = (courses: MyCourse[]): MyCourse[] =>
    courses.filter((course) => course.status === 'ACTIVE');

// One course, not a switcher: every block answers what to do now, and two
// answers at once is not an answer. The web panel keeps the same rule in
// strefa-kierowcy/lib/panel/panel-course.ts, pinned by
// validate-current-course-parity.mjs.
export function pickCurrentCourse(courses: MyCourse[]): MyCourse | null {
    const active = activeCourses(courses);
    const pool = active.length > 0 ? active : courses;

    // The earliest start is the course closest to its exam; a tie goes to the
    // lower uuid so web and mobile land on the same one, not on API order.
    return (
        [...pool]
            .sort((a, b) => {
                if (a.startedAt < b.startedAt) return -1;
                if (b.startedAt < a.startedAt) return 1;
                return a.uuid.localeCompare(b.uuid);
            })
            .at(0) ?? null
    );
}
