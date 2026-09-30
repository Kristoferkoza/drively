import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getAcceleratedExamExplanation,
    getResumedExamModeNotice,
    isAcceleratedExamRequested,
    withAcceleratedExam,
} from '@/app/(dashboard)/teoria/lib/accelerated-exam';

const HINT = 'Dostępne z pełnym dostępem od szkoły jazdy';

describe('withAcceleratedExam', () => {
    it('adds the mode to the exam address and keeps the category', () => {
        const href = withAcceleratedExam(
            '/teoria/egzamin-probny?kategoria=B',
            true,
        );

        assert.equal(
            href,
            '/teoria/egzamin-probny?kategoria=B&tryb=przyspieszony',
        );
        assert.equal(
            isAcceleratedExamRequested(
                Object.fromEntries(new URLSearchParams(href.split('?')[1])),
            ),
            true,
        );
    });

    it('leaves the address alone when the mode is off', () => {
        assert.equal(
            withAcceleratedExam('/teoria/egzamin-probny', false),
            '/teoria/egzamin-probny',
        );
        assert.equal(isAcceleratedExamRequested({}), false);
        assert.equal(isAcceleratedExamRequested({ tryb: 'inny' }), false);
    });
});

describe('getAcceleratedExamExplanation', () => {
    it('explains the mode without claiming it mirrors the real exam', () => {
        const text = getAcceleratedExamExplanation(true, HINT).join(' ');

        assert.match(text, /od razu/);
        assert.match(text, /Czas na pytanie jest ten sam/);
        assert.match(text, /nie odwzorowuje/);
        assert.doesNotMatch(text, new RegExp(HINT));
    });

    it('says where access comes from when the switch is off limits', () => {
        const paragraphs = getAcceleratedExamExplanation(false, HINT);

        assert.equal(paragraphs.at(-1), `${HINT}.`);
    });
});

describe('getResumedExamModeNotice', () => {
    it('says nothing when the resumed attempt runs in the chosen mode', () => {
        assert.equal(getResumedExamModeNotice(true, true), null);
        assert.equal(getResumedExamModeNotice(false, false), null);
    });

    it('names the mode an unfinished attempt resumed in when the switch changed since', () => {
        assert.match(
            getResumedExamModeNotice(true, false) ?? '',
            /w trybie zwykłym/,
        );
        assert.match(
            getResumedExamModeNotice(false, true) ?? '',
            /w trybie przyspieszonym/,
        );
    });
});
