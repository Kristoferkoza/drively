import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getNextFeedbackQuestions,
    getPracticeProgressLabel,
    type TheoryPracticeFlowQuestion,
} from '@/app/(dashboard)/teoria/hooks/theory-practice-flow-state';

interface TestQuestion extends TheoryPracticeFlowQuestion {
    text: string;
}

const questions: [TestQuestion, TestQuestion, TestQuestion] = [
    { sourceQuestionId: 'q1', text: 'Pierwsze pytanie' },
    { sourceQuestionId: 'q2', text: 'Drugie pytanie' },
    { sourceQuestionId: 'q3', text: 'Trzecie pytanie' },
];

describe('theory practice flow state', () => {
    it('builds the current progress label', () => {
        assert.equal(
            getPracticeProgressLabel({
                currentQuestion: questions[1],
                currentIndex: 1,
                totalQuestions: questions.length,
            }),
            '2 z 3',
        );
        assert.equal(
            getPracticeProgressLabel({
                currentQuestion: null,
                currentIndex: 0,
                totalQuestions: 0,
            }),
            'Brak pytań',
        );
    });

    it('removes a question from feedback practice when the answer is accepted', () => {
        const nextState = getNextFeedbackQuestions({
            questions,
            currentIndex: 1,
            currentQuestion: questions[1],
            result: { isCorrect: true },
            shouldRemoveQuestion: (result) => result.isCorrect,
        });

        assert.deepEqual(
            nextState.questions.map((question) => question.sourceQuestionId),
            ['q1', 'q3'],
        );
        assert.equal(nextState.currentIndex, 1);
    });

    it('moves a repeated question to the end of the feedback queue', () => {
        const nextState = getNextFeedbackQuestions({
            questions,
            currentIndex: 0,
            currentQuestion: questions[0],
            result: { isCorrect: false },
            shouldRemoveQuestion: (result) => result.isCorrect,
        });

        assert.deepEqual(
            nextState.questions.map((question) => question.sourceQuestionId),
            ['q2', 'q3', 'q1'],
        );
        assert.equal(nextState.currentIndex, 0);
    });

    it('keeps a single repeated question in place', () => {
        const nextState = getNextFeedbackQuestions({
            questions: [questions[0]],
            currentIndex: 0,
            currentQuestion: questions[0],
            result: { isCorrect: false },
            shouldRemoveQuestion: (result) => result.isCorrect,
        });

        assert.deepEqual(nextState.questions, [questions[0]]);
        assert.equal(nextState.currentIndex, 0);
    });
});
