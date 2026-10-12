import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { DriverZoneMove } from '@/app/(dashboard)/strefa-kierowcy/lib/panel/next-moves';
import {
    formatHomeNextLessonLabel,
    formatRemainingTasksLabel,
    pickHomeMove,
} from '@/app/(dashboard)/strona-glowna/lib/blocks';
import type { DrivingLesson } from '@/lib/lesson/schemas';

const move = (
    key: string,
    urgency: DriverZoneMove['urgency'] = 'normal',
): DriverZoneMove => ({
    key,
    title: `Zadanie ${key}`,
    reason: 'powód',
    href: '/moje-kursy',
    actionLabel: 'Otwórz',
    dueAt: null,
    urgency,
});

describe('the one move the home screen shows', () => {
    it('takes nothing when there is nothing to do', () => {
        assert.deepEqual(pickHomeMove([]), {
            move: null,
            remaining: 0,
            decision: null,
        });
    });

    it('prefers an overdue move over the first one in the queue', () => {
        // A queue that shows the oldest item while a deadline has passed is a
        // queue that buried the thing that matters.
        const picked = pickHomeMove([move('a'), move('b', 'overdue')]);

        assert.equal(picked.move?.key, 'b');
        assert.equal(picked.remaining, 1);
    });

    it('keeps the queue order when nothing is overdue', () => {
        const picked = pickHomeMove([move('a', 'soon'), move('b')]);

        assert.equal(picked.move?.key, 'a');
        assert.equal(picked.remaining, 1);
    });

    it('counts everything it did not show as remaining', () => {
        const picked = pickHomeMove([move('a'), move('b'), move('c')]);

        assert.equal(picked.remaining, 2);
    });
});

describe('an offer about to lapse on the home screen', () => {
    it('beats an overdue move, because it disappears on its own', () => {
        const picked = pickHomeMove([
            move('proposal', 'expiring'),
            move('document', 'overdue'),
        ]);

        assert.equal(picked.move?.key, 'proposal');
        assert.equal(picked.remaining, 1);
    });
});

describe('the link to the rest of the queue', () => {
    const proposal = (key: string): DriverZoneMove => ({
        ...move(key),
        dueAt: new Date('2026-10-08T12:00:00Z'),
        dueLabel: 'Potwierdź do',
    });

    it('names the first remaining decision with its deadline', () => {
        const picked = pickHomeMove([move('a'), proposal('lesson')]);

        assert.equal(picked.decision?.key, 'lesson');
        assert.equal(
            formatRemainingTasksLabel(picked.remaining, picked.decision),
            'Odpowiedz na propozycję, do 08.10',
        );
    });

    it('does not name the decision it already shows', () => {
        const picked = pickHomeMove([proposal('lesson'), move('b')]);

        assert.equal(picked.decision, null);
        assert.equal(
            formatRemainingTasksLabel(picked.remaining, picked.decision),
            'Zobacz 1 pozostałe zadanie',
        );
    });

    it('counts the rest when nothing remaining has a deadline to act by', () => {
        assert.equal(
            formatRemainingTasksLabel(2, null),
            'Zobacz 2 pozostałe zadania',
        );
        assert.equal(
            formatRemainingTasksLabel(5, null),
            'Zobacz 5 pozostałych zadań',
        );
    });

    it('keeps the queue order while naming the decision', () => {
        const picked = pickHomeMove([
            move('a', 'soon'),
            proposal('lesson'),
            move('c'),
        ]);

        assert.equal(picked.move?.key, 'a');
        assert.equal(picked.remaining, 2);
    });
});

describe('the next lesson badge on Start', () => {
    const lesson = {
        date: new Date('2026-10-20T00:00:00'),
        startTime: '10:00:00',
        instructorName: 'Jan Instruktor',
    } as DrivingLesson;

    it('says a dated lesson is the next one', () => {
        const label = formatHomeNextLessonLabel(lesson, false);

        assert.ok(label.startsWith('Najbliższa jazda: '));
        assert.ok(label.endsWith('· Jan Instruktor'));
    });

    it('leaves a lesson awaiting its entry without a date to name', () => {
        assert.equal(formatHomeNextLessonLabel(lesson, true), 'Czeka na wpis');
    });
});
