import {
    COURSE_INSTRUCTOR_PROPOSAL_ANCHOR,
    COURSE_LESSON_CARDS_ANCHOR,
    COURSE_NEXT_LESSON_ANCHOR,
    COURSE_PAYMENT_ANCHOR,
} from '@/app/(dashboard)/moje-kursy/lib/course-paths';
import type {
    MyCourse,
    MyCourseLessonCard,
} from '@/app/(dashboard)/moje-kursy/lib/schemas';
import type { CourseExam } from '@/lib/course-exams/schemas';
import type {
    CourseDocument,
    CourseReadiness,
} from '@/lib/course-readiness/schemas';
import { formatDate, formatDateTime } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';
import { myCourseRoutes } from '@/lib/routes';
import { isActiveCourseStatus } from '@/lib/status/courses';

// A move is something the learner alone can finish today, or an exam to be ready for.
// Anything held by the school, the office or the WORD belongs to the waiting track.
export interface DriverZoneMove {
    key: string;
    /** What to do, phrased as the action itself. */
    title: string;
    /** Why it is on top today. */
    reason: string;
    href: string;
    actionLabel: string;
    dueAt: Date | null;
    /** What `dueAt` is when it is a deadline to act by; a plain date reads "Termin". */
    dueLabel?: string;
    /** `expiring` is an offer that lapses on its own if left, above everything else. */
    urgency: 'expiring' | 'overdue' | 'soon' | 'normal';
    /** An official site the next step happens on; linked, never integrated. */
    officialLink?: { href: string; label: string };
}

/** Three is the point at which a list stops being a decision and becomes a backlog. */
const MOVE_LIMIT = 3;

const SOON_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;
// An instructor proposal lives seven days; in its last two, leaving it means losing it.
const EXPIRING_DAYS = 2;

const DOCUMENT_ACTION_STATUSES = new Set([
    'MISSING',
    'NEEDS_CORRECTION',
    'REJECTED',
]);

const getUrgency = (
    dueAt: Date | null,
    now: Date,
): DriverZoneMove['urgency'] => {
    if (!dueAt) return 'normal';
    if (dueAt.getTime() < now.getTime()) return 'overdue';
    if (dueAt.getTime() - now.getTime() <= SOON_DAYS * DAY_MS) return 'soon';

    return 'normal';
};

const getDocumentReason = (document: CourseDocument): string => {
    if (document.status === 'NEEDS_CORRECTION') {
        return document.note || 'Szkoła prosi o poprawkę tego dokumentu.';
    }

    if (document.status === 'REJECTED') {
        return document.note || 'Szkoła odrzuciła ten dokument.';
    }

    return 'Bez niego szkoła nie zapisze Cię do WORD.';
};

const EXAM_TITLE: Record<
    CourseExam['examKind'],
    Record<CourseExam['examType'], string>
> = {
    INTERNAL: {
        THEORY: 'Egzamin wewnętrzny z teorii',
        PRACTICAL: 'Egzamin wewnętrzny z jazdy',
    },
    STATE: {
        THEORY: 'Egzamin teoretyczny w WORD',
        PRACTICAL: 'Egzamin praktyczny w WORD',
    },
};

// The official site WORD exams are booked on.
const WORD_BOOKING_LINK = {
    href: 'https://info-kierowca.pl/',
    label: 'Zapisz się na nowy termin na info-kierowca.pl',
};

const attemptTime = (exam: CourseExam): number =>
    (exam.scheduledAt ?? exam.createdAt).getTime();

const getExamMoves = (course: MyCourse, now: Date): DriverZoneMove[] => {
    const moves: DriverZoneMove[] = [];
    const exams = course.exams.filter((exam) => exam.status !== 'CANCELLED');
    const examsHref = myCourseRoutes.detailsExams.format({
        courseUuid: course.uuid,
    });

    const upcoming = exams
        .filter(
            (exam) =>
                exam.status === 'SCHEDULED' &&
                exam.scheduledAt !== null &&
                exam.scheduledAt.getTime() >= now.getTime(),
        )
        .sort((first, second) => attemptTime(first) - attemptTime(second))[0];
    if (upcoming?.scheduledAt) {
        moves.push({
            key: `exam:${upcoming.uuid}`,
            title: EXAM_TITLE[upcoming.examKind][upcoming.examType],
            reason: `${formatDateTime(upcoming.scheduledAt)}. Szczegóły masz na zakładce Egzaminy.`,
            href: examsHref,
            actionLabel: 'Zobacz egzamin',
            dueAt: upcoming.scheduledAt,
            urgency: getUrgency(upcoming.scheduledAt, now),
        });
    }

    // Only the latest attempt of each exam speaks: a failure followed by a new
    // date or a pass is already behind the learner.
    const latestAttempts = new Map<string, CourseExam>();
    for (const exam of exams) {
        const key = `${exam.examKind}:${exam.examType}`;
        const current = latestAttempts.get(key);
        if (!current || attemptTime(exam) > attemptTime(current)) {
            latestAttempts.set(key, exam);
        }
    }

    for (const exam of latestAttempts.values()) {
        if (exam.status !== 'FAILED') continue;

        const isState = exam.examKind === 'STATE';
        moves.push({
            key: `exam-retry:${exam.uuid}`,
            title: isState
                ? 'Kolejne podejście do egzaminu w WORD'
                : 'Kolejne podejście do egzaminu wewnętrznego',
            reason: isState
                ? 'Tym razem się nie udało, a wiele osób zdaje za kolejnym podejściem. Szkoła umówi z Tobą dodatkowe jazdy, a nowy termin egzaminu rezerwujesz sam.'
                : 'Tym razem się nie udało, to częsty etap kursu. Szkoła umówi z Tobą dodatkowe jazdy przed kolejnym podejściem.',
            href: myCourseRoutes.detailsMessages.format({
                courseUuid: course.uuid,
            }),
            actionLabel: 'Napisz do szkoły',
            dueAt: null,
            // A failure with nothing booked after it outranks a booked exam: the
            // learner is not ready, whatever the next date on the list says.
            urgency: 'overdue',
            ...(isState ? { officialLink: WORD_BOOKING_LINK } : {}),
        });
    }

    return moves;
};

const URGENCY_ORDER: Record<DriverZoneMove['urgency'], number> = {
    expiring: 0,
    overdue: 1,
    soon: 2,
    normal: 3,
};

/** What puts the course on top of the home screen. */
export const isPressingMove = (move: DriverZoneMove): boolean =>
    move.urgency === 'expiring' || move.urgency === 'overdue';

interface DriverZoneMovesInput {
    readiness: CourseReadiness | null;
    course: MyCourse | null;
    /** Cards the instructor signed and the learner has not, as the backend lists them. */
    lessonCards: readonly MyCourseLessonCard[];
    now: Date;
}

// Overdue as the backend flags it, never recomputed here from the due dates.
const getOverdueInstallmentMove = (course: MyCourse): DriverZoneMove | null => {
    const overdue = course.installments.installments.filter(
        (installment) => installment.isOverdue,
    );
    const [first] = overdue;
    if (!first) return null;

    const oldestDueOn = overdue.reduce(
        (oldest, installment) =>
            installment.dueOn.getTime() < oldest.getTime()
                ? installment.dueOn
                : oldest,
        first.dueOn,
    );

    return {
        key: `installments-overdue:${course.uuid}`,
        title: 'Opłać zaległą ratę',
        reason: `Termin minął ${formatDate(oldestDueOn)}. Do zapłaty szkole: ${formatMoney(course.installments.overdueAmount)}.`,
        href: `${myCourseRoutes.details.format({ courseUuid: course.uuid })}#${COURSE_PAYMENT_ANCHOR}`,
        actionLabel: 'Zobacz płatność',
        // Orders the move only; without a dueLabel Start does not offer it as a decision to answer.
        dueAt: oldestDueOn,
        urgency: 'overdue',
    };
};

const getLessonCardsMove = (
    course: MyCourse,
    lessonCards: readonly MyCourseLessonCard[],
): DriverZoneMove | null =>
    lessonCards.length === 0
        ? null
        : {
              key: `lesson-cards:${course.uuid}`,
              title: 'Podpisz kartę jazdy',
              reason: `Instruktor już podpisał. Karty jazd czekające na Twój podpis: ${lessonCards.length}.`,
              href: `${myCourseRoutes.details.format({ courseUuid: course.uuid })}#${COURSE_LESSON_CARDS_ANCHOR}`,
              actionLabel: 'Podpisz kartę',
              dueAt: null,
              urgency: 'normal',
          };

export const getDriverZoneMoves = ({
    readiness,
    course,
    lessonCards,
    now,
}: DriverZoneMovesInput): DriverZoneMove[] => {
    // The panel falls back to the most recent closed course so the header has
    // something to say, but a closed course is not a source of tasks: the school
    // cannot act on a document for an enrolment it already ended.
    if (!course || !isActiveCourseStatus(course.status)) return [];

    const moves: DriverZoneMove[] = [];
    const formalitiesHref = myCourseRoutes.detailsFormalities.format({
        courseUuid: course.uuid,
    });

    for (const document of readiness?.documents ?? []) {
        if (!document.required) continue;
        if (!DOCUMENT_ACTION_STATUSES.has(document.status)) continue;

        moves.push({
            key: `document:${document.uuid}`,
            title: `Dostarcz dokument: ${document.typeLabel}`,
            reason: getDocumentReason(document),
            href: formalitiesHref,
            actionLabel: 'Przejdź do formalności',
            dueAt: null,
            urgency: document.status === 'MISSING' ? 'normal' : 'overdue',
        });
    }

    const installmentMove = getOverdueInstallmentMove(course);
    if (installmentMove) moves.push(installmentMove);

    const lessonCardsMove = getLessonCardsMove(course, lessonCards);
    if (lessonCardsMove) moves.push(lessonCardsMove);

    const pendingProposal = course.instructorAssignmentProposals.find(
        (proposal) => proposal.status === 'PENDING',
    );
    if (pendingProposal) {
        const dueAt = pendingProposal.expiresAt;

        moves.push({
            key: `instructor-proposal:${pendingProposal.uuid}`,
            title: 'Odpowiedz na propozycję instruktora',
            reason: `Szkoła proponuje instruktora: ${pendingProposal.proposedInstructorName}. Bez odpowiedzi propozycja wygaśnie.`,
            href: `${myCourseRoutes.details.format({ courseUuid: course.uuid })}#${COURSE_INSTRUCTOR_PROPOSAL_ANCHOR}`,
            actionLabel: 'Zobacz propozycję',
            dueAt,
            dueLabel: 'Odpowiedz do',
            urgency:
                dueAt.getTime() - now.getTime() <= EXPIRING_DAYS * DAY_MS
                    ? 'expiring'
                    : 'soon',
        });
    }

    const proposedLesson = course.nextLesson;
    if (
        proposedLesson?.status === 'proposed' &&
        proposedLesson.canAcceptProposal
    ) {
        const dueAt = proposedLesson.confirmationDeadlineAt ?? null;

        moves.push({
            key: `lesson-proposal:${proposedLesson.uuid}`,
            title: 'Potwierdź termin jazdy',
            reason: dueAt
                ? 'Bez potwierdzenia termin przepadnie.'
                : 'Szkoła czeka na Twoją odpowiedź.',
            // The accept and decline buttons sit on the course overview's next
            // lesson card, not on the calendar tab.
            href: `${myCourseRoutes.details.format({ courseUuid: course.uuid })}#${COURSE_NEXT_LESSON_ANCHOR}`,
            actionLabel: 'Odpowiedz na propozycję',
            dueAt,
            dueLabel: 'Potwierdź do',
            urgency: getUrgency(dueAt, now),
        });
    }

    moves.push(...getExamMoves(course, now));

    return moves
        .sort((first, second) => {
            const byUrgency =
                URGENCY_ORDER[first.urgency] - URGENCY_ORDER[second.urgency];
            if (byUrgency !== 0) return byUrgency;

            return (
                (first.dueAt?.getTime() ?? Infinity) -
                (second.dueAt?.getTime() ?? Infinity)
            );
        })
        .slice(0, MOVE_LIMIT);
};
