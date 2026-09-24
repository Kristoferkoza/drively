import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { theoryQuestionSchema } from '@/app/(dashboard)/teoria/lib/schemas';
import { examAnswerRequestSchema } from '@/lib/theory/schemas';

const question = {
    id: 7,
    sourceQuestionId: 'Q-7',
    scope: 'basic',
    points: 2,
    text: 'Czy wolno?',
    options: [
        { key: 'YES', label: 'Tak' },
        { key: 'NO', label: 'Nie' },
    ],
};

describe('theoryQuestionSchema', () => {
    it('accepts a catalogue question without media', () => {
        assert.equal(theoryQuestionSchema.safeParse(question).success, true);
    });

    it('refuses a point value outside the statutory 1-3', () => {
        assert.equal(
            theoryQuestionSchema.safeParse({ ...question, points: 4 }).success,
            false,
        );
    });
});

describe('examAnswerRequestSchema', () => {
    it('accepts an answer and a skipped question', () => {
        assert.equal(
            examAnswerRequestSchema.safeParse({
                questionId: 'q1',
                selectedAnswer: 'A',
            }).success,
            true,
        );
        assert.equal(
            examAnswerRequestSchema.safeParse({
                questionId: 'q1',
                selectedAnswer: null,
            }).success,
            true,
        );
    });

    it('refuses a missing question id and an unknown answer key', () => {
        assert.equal(
            examAnswerRequestSchema.safeParse({ questionId: '' }).success,
            false,
        );
        assert.equal(
            examAnswerRequestSchema.safeParse({
                questionId: 'q1',
                selectedAnswer: 'D',
            }).success,
            false,
        );
    });
});
