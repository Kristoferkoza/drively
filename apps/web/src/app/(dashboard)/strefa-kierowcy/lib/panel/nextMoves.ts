import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import type {
    CourseDocument,
    CourseReadiness,
} from '@/lib/course-readiness/schemas';
import { myCourseRoutes } from '@/lib/routes';
import { isActiveCourseStatus } from '@/lib/status/courses';

/**
 * What the learner can do right now, and only that.
 *
 * The panel used to show fourteen suggestions pointing at one page. A move is
 * something the learner alone can finish today: a document the school is
 * waiting for, a proposal only they can answer. Anything held by the school,
 * the office or the WORD belongs to the waiting track instead, because telling
 * somebody to act on a case they do not hold is worse than saying nothing.
 */
export interface DriverZoneMove {
    key: string;
    /** What to do, phrased as the action itself. */
    title: string;
    /** Why it is on top today. */
    reason: string;
    href: string;
    actionLabel: string;
    dueAt: Date | null;
    urgency: 'overdue' | 'soon' | 'normal';
}

/** Three is the point at which a list stops being a decision and becomes a backlog. */
const MOVE_LIMIT = 3;

const SOON_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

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

const URGENCY_ORDER: Record<DriverZoneMove['urgency'], number> = {
    overdue: 0,
    soon: 1,
    normal: 2,
};

interface DriverZoneMovesInput {
    readiness: CourseReadiness | null;
    course: MyCourse | null;
    now: Date;
}

export const getDriverZoneMoves = ({
    readiness,
    course,
    now,
}: DriverZoneMovesInput): DriverZoneMove[] => {
    // QA-WEB-090: the panel falls back to the most recent closed course when
    // the learner has no active one (so the header still has something to
    // say), but a closed course is not a source of tasks: the school cannot
    // act on a document for an enrolment it already ended, so nudging the
    // learner to supply one is a false "you must do this" claim.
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

    const pendingProposal = course.instructorAssignmentProposals.find(
        (proposal) => proposal.status === 'PENDING',
    );
    if (pendingProposal) {
        moves.push({
            key: `instructor-proposal:${pendingProposal.uuid}`,
            title: 'Odpowiedz na propozycję instruktora',
            reason: `Szkoła proponuje instruktora: ${pendingProposal.proposedInstructorName}.`,
            href: myCourseRoutes.details.format({ courseUuid: course.uuid }),
            actionLabel: 'Zobacz propozycję',
            dueAt: null,
            urgency: 'soon',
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
            href: myCourseRoutes.detailsBooking.format({
                courseUuid: course.uuid,
            }),
            actionLabel: 'Odpowiedz na propozycję',
            dueAt,
            urgency: getUrgency(dueAt, now),
        });
    }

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
