import { formatLessonLabel } from '@/app/(dashboard)/moje-kursy/lib/utils';
import {
    isPressingMove,
    type DriverZoneMove,
} from '@/app/(dashboard)/strefa-kierowcy/lib/panel/next-moves';
import { formatDayMonth } from '@/lib/formatters/date';
import type { DrivingLesson } from '@/lib/lesson/schemas';
import { formatCountPl } from '@/utils/pluralize-pl';

// The question is never who they are but what they have. Roles must not appear
// here: access is described by permission keys and a data scope, and a role
// inferred on this screen would be a second, competing answer.
export type HomeBlockKey =
    'work' | 'joinRequest' | 'course' | 'theory' | 'start';

export interface HomeBlockState {
    /** How many schools this person works at. Zero means they do not. */
    schoolCount: number;
    /** Requests to join a school's staff that no school has decided yet. */
    pendingJoinRequestCount: number;
    hasEnrollments: boolean;
    hasTheoryActivity: boolean;
    /** The learner's own preference, not a capability. */
    hideLearningSection: boolean;
}

/** What somebody is paid to do outranks what they are learning, and both outrank a figure. */
const FIXED_ORDER: readonly HomeBlockKey[] = [
    'work',
    'joinRequest',
    'course',
    'theory',
    'start',
];

export const resolveHomeBlocks = (state: HomeBlockState): HomeBlockKey[] => {
    const keys: HomeBlockKey[] = [];

    if (state.schoolCount > 0) keys.push('work');
    if (state.pendingJoinRequestCount > 0) keys.push('joinRequest');
    if (state.hasEnrollments) keys.push('course');
    if (state.hasTheoryActivity && !state.hideLearningSection) {
        keys.push('theory');
    }

    // The starting block is a block of its own, not the empty state of the
    // others: somebody who has just registered is owed a way in, not three
    // cards reading zero. A request still waiting is news, not a way in.
    return keys.some((key) => key !== 'joinRequest')
        ? keys
        : [...keys, 'start'];
};

/** Payment operations are the start page of whoever runs them and has nothing else waiting here. */
export const startsOnPaymentOperations = (
    keys: readonly HomeBlockKey[],
    isPaymentAdmin: boolean,
): boolean => isPaymentAdmin && keys.every((key) => key === 'start');

/** Everything but an overdue thing keeps the fixed order, so the screen does not reshuffle daily. */
export const orderHomeBlocks = (
    keys: readonly HomeBlockKey[],
    overdue: ReadonlySet<HomeBlockKey>,
): HomeBlockKey[] =>
    [...keys].sort((first, second) => {
        const byUrgency =
            Number(overdue.has(second)) - Number(overdue.has(first));
        if (byUrgency !== 0) return byUrgency;

        return FIXED_ORDER.indexOf(first) - FIXED_ORDER.indexOf(second);
    });

// The full queue lives on the course page; this screen answers "what now" in a
// single line. A pressing move wins over queue order, because a list showing
// the oldest item while a deadline has passed buried the thing that matters.
export const pickHomeMove = (
    moves: readonly DriverZoneMove[],
): {
    move: DriverZoneMove | null;
    remaining: number;
    /** The first move behind the shown one with a deadline to act by. */
    decision: DriverZoneMove | null;
} => {
    const [first] = moves;
    if (!first) return { move: null, remaining: 0, decision: null };

    const move = moves.find(isPressingMove) ?? first;
    const decision =
        moves.find(
            (other) => other !== move && other.dueLabel && other.dueAt,
        ) ?? null;

    return { move, remaining: moves.length - 1, decision };
};

// The link to the rest names a decision it would otherwise hide behind a count.
// Both moves carrying a deadline to act by are proposals (`next-moves.ts`).
export const formatRemainingTasksLabel = (
    remaining: number,
    decision: DriverZoneMove | null,
): string =>
    decision?.dueAt
        ? `Odpowiedz na propozycję, do ${formatDayMonth(decision.dueAt)}`
        : `Zobacz ${formatCountPl(remaining, {
              one: 'pozostałe zadanie',
              few: 'pozostałe zadania',
              many: 'pozostałych zadań',
          })}`;

// A dated lesson says what the date is; one awaiting the school's entry has none.
export const formatHomeNextLessonLabel = (
    lesson: DrivingLesson,
    awaitingSchoolConfirmation: boolean,
): string =>
    awaitingSchoolConfirmation
        ? formatLessonLabel(lesson, true)
        : `Najbliższa jazda: ${formatLessonLabel(lesson)}`;
