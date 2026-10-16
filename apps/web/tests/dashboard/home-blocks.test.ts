import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    orderHomeBlocks,
    resolveHomeBlocks,
    startsOnPaymentOperations,
    type HomeBlockKey,
    type HomeBlockState,
} from '@/app/(dashboard)/strona-glowna/lib/blocks';

const state = (overrides: Partial<HomeBlockState> = {}): HomeBlockState => ({
    schoolCount: 0,
    pendingJoinRequestCount: 0,
    hasEnrollments: false,
    hasTheoryActivity: false,
    hideLearningSection: false,
    ...overrides,
});

describe('which home blocks a person is owed', () => {
    it('gives somebody with nothing yet a starting point', () => {
        // Not three cards reading zero: an absent value is not a value.
        assert.deepEqual(resolveHomeBlocks(state()), ['start']);
    });

    it('keeps the course block for a graduate with no theory history', () => {
        // The backend counts a closed course, so the graduate is not handed the
        // starting block meant for a new account.
        assert.deepEqual(resolveHomeBlocks(state({ hasEnrollments: true })), [
            'course',
        ]);
    });

    it('never puts the starting block next to a real one', () => {
        const keys = resolveHomeBlocks(state({ hasEnrollments: true }));

        assert.ok(!keys.includes('start'));
    });

    it('shows work and course together, because one person can be both', () => {
        // The whole point of composing by state: an instructor taking a course
        // of their own is not an edge case to pick a side for.
        assert.deepEqual(
            resolveHomeBlocks(state({ schoolCount: 1, hasEnrollments: true })),
            ['work', 'course'],
        );
    });

    it('leaves theory out for an employee who never opened it', () => {
        assert.deepEqual(resolveHomeBlocks(state({ schoolCount: 1 })), [
            'work',
        ]);
    });

    it('shows theory to somebody learning it without any course', () => {
        assert.deepEqual(
            resolveHomeBlocks(state({ hasTheoryActivity: true })),
            ['theory'],
        );
    });

    it('respects the learner hiding the learning section', () => {
        assert.deepEqual(
            resolveHomeBlocks(
                state({
                    hasEnrollments: true,
                    hasTheoryActivity: true,
                    hideLearningSection: true,
                }),
            ),
            ['course'],
        );
    });
});

describe('the order the blocks are read in', () => {
    const all: HomeBlockKey[] = ['work', 'course', 'theory'];

    it('keeps the fixed order when nothing is late', () => {
        assert.deepEqual(orderHomeBlocks(all, new Set()), all);
    });

    it('floats a block carrying something overdue to the top', () => {
        assert.deepEqual(orderHomeBlocks(all, new Set(['course'])), [
            'course',
            'work',
            'theory',
        ]);
    });

    it('keeps the fixed order among blocks that are equally late', () => {
        assert.deepEqual(orderHomeBlocks(all, new Set(['theory', 'course'])), [
            'course',
            'theory',
            'work',
        ]);
    });

    it('does not mutate what it was given', () => {
        const input: HomeBlockKey[] = ['work', 'course'];
        orderHomeBlocks(input, new Set(['course']));

        assert.deepEqual(input, ['work', 'course']);
    });
});

describe('a request to join a school still waiting', () => {
    it('stands next to the starting point for somebody with nothing else', () => {
        assert.deepEqual(
            resolveHomeBlocks(state({ pendingJoinRequestCount: 1 })),
            ['joinRequest', 'start'],
        );
    });

    it('comes after the work block and before the course', () => {
        assert.deepEqual(
            resolveHomeBlocks(
                state({
                    schoolCount: 1,
                    pendingJoinRequestCount: 1,
                    hasEnrollments: true,
                }),
            ),
            ['work', 'joinRequest', 'course'],
        );
    });

    it('keeps its place when nothing is overdue', () => {
        assert.deepEqual(orderHomeBlocks(['joinRequest', 'start'], new Set()), [
            'joinRequest',
            'start',
        ]);
    });
});

describe('where the payment desk starts', () => {
    it('starts on payment operations when home has nothing else for them', () => {
        assert.equal(
            startsOnPaymentOperations(resolveHomeBlocks(state()), true),
            true,
        );
    });

    it('keeps home for anybody with work, a course or a request waiting', () => {
        for (const overrides of [
            { schoolCount: 1 },
            { hasEnrollments: true },
            { pendingJoinRequestCount: 1 },
        ]) {
            const keys = resolveHomeBlocks(state(overrides));
            assert.equal(startsOnPaymentOperations(keys, true), false);
        }
    });

    it('never sends an account without that permission there', () => {
        assert.equal(
            startsOnPaymentOperations(resolveHomeBlocks(state()), false),
            false,
        );
    });
});
