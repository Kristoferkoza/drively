import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    canStudentCancelLesson,
    canStudentModifyLesson,
    formatStudentLessonPolicyLine,
} from '@/app/(dashboard)/moje-kursy/_calendar/student-lesson-policy';

describe('canStudentModifyLesson', () => {
    const now = new Date('2026-07-03T12:00:00+02:00');

    it('pozwala na zmiane, gdy start jest poza oknem polityki', () => {
        assert.equal(
            canStudentModifyLesson(
                new Date('2026-07-05T12:00:00+02:00'),
                24,
                now,
            ),
            true,
        );
    });

    it('blokuje zmiane wewnatrz okna polityki', () => {
        assert.equal(
            canStudentModifyLesson(
                new Date('2026-07-04T11:59:00+02:00'),
                24,
                now,
            ),
            false,
        );
    });

    it('pozwala dokladnie na granicy okna', () => {
        assert.equal(
            canStudentModifyLesson(
                new Date('2026-07-04T12:00:00+02:00'),
                24,
                now,
            ),
            true,
        );
    });

    it('przy polityce 0 h pozwala az do startu jazdy', () => {
        assert.equal(
            canStudentModifyLesson(
                new Date('2026-07-03T12:00:01+02:00'),
                0,
                now,
            ),
            true,
        );
        assert.equal(
            canStudentModifyLesson(
                new Date('2026-07-03T11:59:59+02:00'),
                0,
                now,
            ),
            false,
        );
    });
});

describe('canStudentCancelLesson', () => {
    const now = new Date('2026-07-03T12:00:00+02:00');

    it('pozwala odwolac az do startu jazdy (takze wewnatrz okna polityki)', () => {
        assert.equal(
            canStudentCancelLesson(new Date('2026-07-03T12:00:01+02:00'), now),
            true,
        );
    });

    it('blokuje odwolanie od momentu startu jazdy', () => {
        assert.equal(
            canStudentCancelLesson(new Date('2026-07-03T12:00:00+02:00'), now),
            false,
        );
        assert.equal(
            canStudentCancelLesson(new Date('2026-07-03T11:00:00+02:00'), now),
            false,
        );
    });
});

describe('formatStudentLessonPolicyLine', () => {
    it('opisuje okno w godzinach', () => {
        assert.equal(
            formatStudentLessonPolicyLine(24),
            'Możesz odwołać lub przełożyć jazdę najpóźniej 24 h przed startem.',
        );
    });

    it('przy 0 h mowi o mozliwosci zmian do startu', () => {
        assert.equal(
            formatStudentLessonPolicyLine(0),
            'Możesz odwołać lub przełożyć jazdę do jej startu.',
        );
    });
});
