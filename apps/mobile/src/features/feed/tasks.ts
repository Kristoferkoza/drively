import { type MyCourse } from '@/features/courses/api';
import {
    outstandingDocuments,
    type CourseReadiness,
} from '@/features/courses/readiness';
import { type TheorySummary } from '@/features/theory/api';
import { formatDate } from '@/lib/date';
import { plural } from '@/lib/plural';

/**
 * Semantic weight of a feed entry.
 *
 * The same four tones the design system uses elsewhere, so a card here means
 * the same thing as a badge on a course screen.
 */
export type FeedTaskTone = 'primary' | 'warning' | 'info' | 'success';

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
    readiness: CourseReadiness | null;
}

/**
 * "24.07, 15:30-17:00" from the parts the lesson payload carries.
 *
 * The backend already localises the lesson (`date` and `HH:MM:SS` in the
 * school's timezone), so the strings are reformatted rather than re-parsed
 * through `Date` - that is what keeps a late-evening lesson from sliding a day
 * on a phone set to another zone.
 */
const formatLessonWhen = (lesson: {
    date: string;
    startTime: string;
    endTime: string;
}): string => {
    const day = formatDate(lesson.date);
    const from = lesson.startTime.slice(0, 5);
    const to = lesson.endTime.slice(0, 5);
    return [day, from && to ? `${from}-${to}` : from]
        .filter(Boolean)
        .join(', ');
};

/**
 * Turns the course the learner is actually in into an ordered "what now?" list.
 *
 * Everything here is derived from responses the app already fetches - there is
 * no feed endpoint, and inventing one would put a second opinion about
 * priority on the server. The order is the answer: a proposal expires, a lesson
 * happens tomorrow, a payment has a deadline, theory waits. Rules that cannot
 * be answered from the data at hand are absent rather than guessed.
 */
export function buildFeedTasks({
    course,
    theory,
    readiness,
}: FeedInput): FeedTask[] {
    if (!course) return [];

    const tasks: FeedTask[] = [];
    const courseHref = `/kurs/${course.uuid}`;
    const lesson = course.nextLesson;

    // 1. A proposal blocks the instructor, the vehicle and the learner's hours,
    //    and expires on its own - it is the only entry with a clock running.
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
                href: `${courseHref}/jazdy`,
            },
        });
    }

    // 2. The next confirmed lesson: the one thing a learner opens the app for.
    if (lesson && lesson.status === 'scheduled') {
        tasks.push({
            id: 'next-lesson',
            tone: 'primary',
            title: `Najbliższa jazda: ${formatLessonWhen(lesson)}`,
            meta: [lesson.instructorName, lesson.startLocation]
                .filter(Boolean)
                .join(' · '),
            action: { label: 'Szczegóły jazdy', href: `${courseHref}/jazdy` },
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
            action: { label: 'Zobacz kurs', href: courseHref },
        });
    } else if (!course.payment) {
        tasks.push({
            id: 'payment-missing',
            tone: 'warning',
            title: 'Kurs czeka na opłatę',
            meta: 'Do czasu opłacenia szkoła może wstrzymać zapisy na jazdy.',
            action: { label: 'Zobacz kurs', href: courseHref },
        });
    }

    // 4. Paperwork. It is the learner's move and it blocks the exam, so it
    //    stands above things nobody expects them to do anything about.
    const outstanding = readiness
        ? outstandingDocuments(readiness.documents)
        : [];
    if (outstanding.length > 0) {
        const first = outstanding[0];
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
                href: `${courseHref}/formalnosci`,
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
                href: `${courseHref}/wiadomosci`,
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
            action: { label: 'Ucz się teorii', href: '/teoria' },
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

/**
 * Whether the "Co teraz" feed section has anything true left to say.
 *
 * Composed from what this person has, not from what they are called: the
 * section's own empty state ("Nie masz jeszcze kursu") is a prompt for a
 * prospective learner, and it stops being true the moment somebody is active
 * staff at a school with no course of their own, that person's "what now" lives
 * on the Praca tab instead (mirrors the web home screen's block composition).
 */
export function showsCourseFeed({
    isStaff,
    hasCourse,
}: {
    isStaff: boolean;
    hasCourse: boolean;
}): boolean {
    return hasCourse || !isStaff;
}

/**
 * The course the feed talks about.
 *
 * A learner can hold more than one enrollment; the feed is a single answer, so
 * it picks the active course with the nearest lesson, then any active course,
 * then whatever exists. Same rule the home screen used before the feed.
 */
export function primaryCourse(courses: MyCourse[]): MyCourse | null {
    const active = courses.filter((course) => course.status === 'ACTIVE');
    const soonest = [...active]
        .filter((course) => course.nextLessonAt)
        .sort(
            (a, b) =>
                new Date(a.nextLessonAt as string).getTime() -
                new Date(b.nextLessonAt as string).getTime(),
        );

    return soonest[0] ?? active[0] ?? courses[0] ?? null;
}
