import type { DriverZoneMove } from '@/app/(dashboard)/strefa-kierowcy/lib/panel/nextMoves';

/**
 * Which blocks the home screen owes this person, and in what order.
 *
 * The question is never "who are they" but "what do they have": where they
 * work, whether they are enrolled, whether they have opened theory. Roles do
 * not appear here and must not. Access in this product is described by
 * permission keys and a data scope, and a role inferred on this screen would be
 * a second, competing answer to a question that has already been settled.
 *
 * Keeping the decision here, as a pure function over four booleans, is what
 * makes it testable without a server, a session or a database.
 */
export type HomeBlockKey = 'work' | 'course' | 'theory' | 'start';

export interface HomeBlockState {
    /** How many schools this person works at. Zero means they do not. */
    schoolCount: number;
    hasEnrollments: boolean;
    hasTheoryActivity: boolean;
    /** The learner's own preference, not a capability. */
    hideLearningSection: boolean;
}

/**
 * Work, then the course, then theory: what somebody is being paid to do
 * outranks what they are learning, and both outrank a progress figure.
 */
const FIXED_ORDER: readonly HomeBlockKey[] = ['work', 'course', 'theory'];

export const resolveHomeBlocks = (state: HomeBlockState): HomeBlockKey[] => {
    const keys: HomeBlockKey[] = [];

    if (state.schoolCount > 0) keys.push('work');
    if (state.hasEnrollments) keys.push('course');
    if (state.hasTheoryActivity && !state.hideLearningSection) {
        keys.push('theory');
    }

    // The starting block is a block of its own, not the empty state of the
    // others: somebody who has just registered is owed a way in, not three
    // cards reading zero.
    return keys.length > 0 ? keys : ['start'];
};

/**
 * An overdue thing outranks the reading order, because DESIGN.md puts the
 * operational alert and the next step ahead of statistics. Everything else
 * keeps the fixed order, so the screen does not reshuffle itself day to day and
 * a reader can learn where to look.
 */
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

/**
 * The one move the home screen shows, and how many stay behind.
 *
 * The full queue lives in the driver zone; this screen answers "what now" in a
 * single line, beside the work and theory blocks. An overdue move wins over
 * queue order, because a list that shows the oldest item while a deadline has
 * passed is a list that buried the thing that matters.
 */
export const pickHomeMove = (
    moves: readonly DriverZoneMove[],
): { move: DriverZoneMove | null; remaining: number } => {
    if (moves.length === 0) return { move: null, remaining: 0 };

    const overdue = moves.find((candidate) => candidate.urgency === 'overdue');

    return { move: overdue ?? moves[0], remaining: moves.length - 1 };
};
