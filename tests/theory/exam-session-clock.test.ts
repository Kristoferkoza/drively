import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getEffectiveQuestionDeadlineAtMs,
    getGlobalDeadlineAtMs,
    getGlobalRemainingMs,
    getPhaseRemainingMs,
    getQuestionDeadlineAtMs,
    getQuestionPhase,
    getQuestionRemainingMs,
    getQuestionTiming,
    getReadDeadlineAtMs,
    getReadRemainingMs,
    toQuestionState,
} from '@/app/(dashboard)/teoria/lib/exam-session.clock';
import {
    BASIC_ANSWER_SECONDS,
    BASIC_READ_SECONDS,
    EXAM_TOTAL_SECONDS,
    SPECIALIST_TOTAL_SECONDS,
} from '@/app/(dashboard)/teoria/lib/exam-session.constants';
import type {
    ExamQuestion,
    ExamQuestionState,
} from '@/app/(dashboard)/teoria/lib/exam-session.types';

const SECOND_IN_MS = 1000;

const basicQuestion: ExamQuestion = {
    id: 'q-basic',
    scope: 'basic',
    points: 2,
    text: 'Czy wolno przekroczyc linie ciagla?',
    options: [
        { key: 'TAK', label: 'Tak' },
        { key: 'NIE', label: 'Nie' },
    ],
    correctAnswer: 'NIE',
};

const specialistQuestion: ExamQuestion = {
    id: 'q-specialist',
    scope: 'specialist',
    points: 3,
    text: 'Jaka jest maksymalna predkosc na autostradzie?',
    options: [
        { key: 'A', label: '120 km/h' },
        { key: 'B', label: '140 km/h' },
        { key: 'C', label: '100 km/h' },
    ],
    correctAnswer: 'A',
};

const START_MS = 1_000_000;

const makeQuestionState = (
    question: ExamQuestion,
    startedAtMs = START_MS,
): ExamQuestionState => toQuestionState(question, startedAtMs);

describe('getQuestionTiming', () => {
    it('splits read/answer time for basic scope questions', () => {
        const timing = getQuestionTiming({ scope: 'basic' });

        assert.equal(timing.readSeconds, BASIC_READ_SECONDS);
        assert.equal(timing.answerSeconds, BASIC_ANSWER_SECONDS);
        assert.equal(
            timing.totalSeconds,
            BASIC_READ_SECONDS + BASIC_ANSWER_SECONDS,
        );
    });

    it('gives specialist scope questions zero read time and all time in answer', () => {
        const timing = getQuestionTiming({ scope: 'specialist' });

        assert.equal(timing.readSeconds, 0);
        assert.equal(timing.answerSeconds, SPECIALIST_TOTAL_SECONDS);
        assert.equal(timing.totalSeconds, SPECIALIST_TOTAL_SECONDS);
    });
});

describe('getQuestionDeadlineAtMs', () => {
    it('adds the full basic timing window to the start time', () => {
        const deadline = getQuestionDeadlineAtMs({ scope: 'basic' }, START_MS);

        assert.equal(
            deadline,
            START_MS +
                (BASIC_READ_SECONDS + BASIC_ANSWER_SECONDS) * SECOND_IN_MS,
        );
    });

    it('adds the full specialist timing window to the start time', () => {
        const deadline = getQuestionDeadlineAtMs(
            { scope: 'specialist' },
            START_MS,
        );

        assert.equal(
            deadline,
            START_MS + SPECIALIST_TOTAL_SECONDS * SECOND_IN_MS,
        );
    });
});

describe('getReadDeadlineAtMs', () => {
    it('adds readSeconds to startedAtMs', () => {
        const deadline = getReadDeadlineAtMs({
            startedAtMs: START_MS,
            readSeconds: BASIC_READ_SECONDS,
        });

        assert.equal(deadline, START_MS + BASIC_READ_SECONDS * SECOND_IN_MS);
    });

    it('equals startedAtMs when readSeconds is zero (specialist)', () => {
        const deadline = getReadDeadlineAtMs({
            startedAtMs: START_MS,
            readSeconds: 0,
        });

        assert.equal(deadline, START_MS);
    });
});

describe('getGlobalDeadlineAtMs', () => {
    it('adds the full exam duration to the session start time', () => {
        const deadline = getGlobalDeadlineAtMs({ startedAtMs: START_MS });

        assert.equal(deadline, START_MS + EXAM_TOTAL_SECONDS * SECOND_IN_MS);
    });
});

describe('getGlobalRemainingMs', () => {
    const globalDeadlineAtMs = START_MS + EXAM_TOTAL_SECONDS * SECOND_IN_MS;

    it('returns positive remaining time before the deadline', () => {
        assert.equal(
            getGlobalRemainingMs({ globalDeadlineAtMs }, START_MS),
            EXAM_TOTAL_SECONDS * SECOND_IN_MS,
        );
    });

    it('returns exactly 0 at the exact deadline instant', () => {
        assert.equal(
            getGlobalRemainingMs({ globalDeadlineAtMs }, globalDeadlineAtMs),
            0,
        );
    });

    it('clamps to 0 (never negative) past the deadline', () => {
        assert.equal(
            getGlobalRemainingMs(
                { globalDeadlineAtMs },
                globalDeadlineAtMs + 5000,
            ),
            0,
        );
    });
});

describe('getQuestionRemainingMs', () => {
    const deadlineAtMs = START_MS + 10_000;

    it('returns 0 when the question is null', () => {
        assert.equal(getQuestionRemainingMs(null, START_MS), 0);
    });

    it('returns positive remaining time before the deadline', () => {
        assert.equal(
            getQuestionRemainingMs({ deadlineAtMs }, START_MS),
            10_000,
        );
    });

    it('returns exactly 0 at the exact deadline instant', () => {
        assert.equal(getQuestionRemainingMs({ deadlineAtMs }, deadlineAtMs), 0);
    });

    it('clamps to 0 (never negative) past the deadline', () => {
        assert.equal(
            getQuestionRemainingMs({ deadlineAtMs }, deadlineAtMs + 5000),
            0,
        );
    });
});

describe('getReadRemainingMs', () => {
    const startedAtMs = START_MS;
    const readSeconds = BASIC_READ_SECONDS;
    const readDeadlineAtMs = startedAtMs + readSeconds * SECOND_IN_MS;

    it('returns 0 when the question is null', () => {
        assert.equal(getReadRemainingMs(null, START_MS), 0);
    });

    it('returns positive remaining time before the read deadline', () => {
        assert.equal(
            getReadRemainingMs({ startedAtMs, readSeconds }, startedAtMs),
            readSeconds * SECOND_IN_MS,
        );
    });

    it('returns exactly 0 at the exact read deadline instant', () => {
        assert.equal(
            getReadRemainingMs({ startedAtMs, readSeconds }, readDeadlineAtMs),
            0,
        );
    });

    it('clamps to 0 (never negative) past the read deadline', () => {
        assert.equal(
            getReadRemainingMs(
                { startedAtMs, readSeconds },
                readDeadlineAtMs + 5000,
            ),
            0,
        );
    });

    it('returns 0 immediately for specialist scope (readSeconds = 0)', () => {
        assert.equal(
            getReadRemainingMs({ startedAtMs, readSeconds: 0 }, startedAtMs),
            0,
        );
    });
});

describe('getQuestionPhase', () => {
    it('returns "expired" when the question is null', () => {
        assert.equal(getQuestionPhase(null, START_MS), 'expired');
    });

    it('returns "read" while within the read window for a basic question', () => {
        const state = makeQuestionState(basicQuestion);

        assert.equal(getQuestionPhase(state, state.startedAtMs), 'read');
        assert.equal(
            getQuestionPhase(
                state,
                state.startedAtMs + (BASIC_READ_SECONDS - 1) * SECOND_IN_MS,
            ),
            'read',
        );
    });

    it('transitions to "answer" at the exact read-deadline instant', () => {
        const state = makeQuestionState(basicQuestion);
        const readDeadlineAtMs = getReadDeadlineAtMs(state);

        assert.equal(getQuestionPhase(state, readDeadlineAtMs), 'answer');
    });

    it('stays "answer" until the overall deadline', () => {
        const state = makeQuestionState(basicQuestion);

        assert.equal(getQuestionPhase(state, state.deadlineAtMs - 1), 'answer');
    });

    it('transitions to "expired" at the exact overall deadline instant', () => {
        const state = makeQuestionState(basicQuestion);

        assert.equal(getQuestionPhase(state, state.deadlineAtMs), 'expired');
    });

    it('is "expired" past the overall deadline', () => {
        const state = makeQuestionState(basicQuestion);

        assert.equal(
            getQuestionPhase(state, state.deadlineAtMs + 5000),
            'expired',
        );
    });

    it('goes straight to "answer" for specialist scope (readSeconds === 0)', () => {
        const state = makeQuestionState(specialistQuestion);

        assert.equal(getQuestionPhase(state, state.startedAtMs), 'answer');
    });
});

describe('getPhaseRemainingMs', () => {
    it('delegates to read-remaining for the "read" phase', () => {
        const state = makeQuestionState(basicQuestion);
        const nowMs = state.startedAtMs + 5 * SECOND_IN_MS;

        assert.equal(
            getPhaseRemainingMs(state, 'read', nowMs),
            getReadRemainingMs(state, nowMs),
        );
        assert.equal(
            getPhaseRemainingMs(state, 'read', nowMs),
            (BASIC_READ_SECONDS - 5) * SECOND_IN_MS,
        );
    });

    it('delegates to question-remaining for the "answer" phase', () => {
        const state = makeQuestionState(basicQuestion);
        const nowMs =
            state.startedAtMs + (BASIC_READ_SECONDS + 5) * SECOND_IN_MS;

        assert.equal(
            getPhaseRemainingMs(state, 'answer', nowMs),
            getQuestionRemainingMs(state, nowMs),
        );
    });

    it('delegates to question-remaining for the "expired" phase', () => {
        const state = makeQuestionState(basicQuestion);
        const nowMs = state.deadlineAtMs + 1000;

        assert.equal(
            getPhaseRemainingMs(state, 'expired', nowMs),
            getQuestionRemainingMs(state, nowMs),
        );
        assert.equal(getPhaseRemainingMs(state, 'expired', nowMs), 0);
    });

    it('handles a null question by returning 0 for any phase', () => {
        assert.equal(getPhaseRemainingMs(null, 'read', START_MS), 0);
        assert.equal(getPhaseRemainingMs(null, 'answer', START_MS), 0);
        assert.equal(getPhaseRemainingMs(null, 'expired', START_MS), 0);
    });
});

describe('getEffectiveQuestionDeadlineAtMs', () => {
    it('uses the per-question deadline when it is earlier than the global one', () => {
        const questionStartedAtMs = START_MS;
        const globalDeadlineAtMs = START_MS + EXAM_TOTAL_SECONDS * SECOND_IN_MS;

        const effective = getEffectiveQuestionDeadlineAtMs({
            question: { scope: 'basic' },
            questionStartedAtMs,
            globalDeadlineAtMs,
        });

        assert.equal(
            effective,
            getQuestionDeadlineAtMs({ scope: 'basic' }, questionStartedAtMs),
        );
        assert.ok(effective < globalDeadlineAtMs);
    });

    it('caps the deadline at the global deadline when the question window would exceed it', () => {
        // Global deadline arrives just 5 seconds after the question starts,
        // well before the basic question's full 35s timing window.
        const questionStartedAtMs = START_MS;
        const globalDeadlineAtMs = START_MS + 5 * SECOND_IN_MS;

        const effective = getEffectiveQuestionDeadlineAtMs({
            question: { scope: 'basic' },
            questionStartedAtMs,
            globalDeadlineAtMs,
        });

        assert.equal(effective, globalDeadlineAtMs);
    });

    it('returns the same value when both deadlines coincide exactly', () => {
        const questionStartedAtMs = START_MS;
        const globalDeadlineAtMs = getQuestionDeadlineAtMs(
            { scope: 'specialist' },
            questionStartedAtMs,
        );

        const effective = getEffectiveQuestionDeadlineAtMs({
            question: { scope: 'specialist' },
            questionStartedAtMs,
            globalDeadlineAtMs,
        });

        assert.equal(effective, globalDeadlineAtMs);
    });
});

describe('toQuestionState', () => {
    it('spreads the source question and attaches basic-scope timing fields', () => {
        const state = toQuestionState(basicQuestion, START_MS);

        assert.deepEqual(
            {
                ...state,
                startedAtMs: undefined,
                readSeconds: undefined,
                answerSeconds: undefined,
                deadlineAtMs: undefined,
            },
            {
                ...basicQuestion,
                startedAtMs: undefined,
                readSeconds: undefined,
                answerSeconds: undefined,
                deadlineAtMs: undefined,
            },
        );
        assert.equal(state.startedAtMs, START_MS);
        assert.equal(state.readSeconds, BASIC_READ_SECONDS);
        assert.equal(state.answerSeconds, BASIC_ANSWER_SECONDS);
        assert.equal(
            state.deadlineAtMs,
            START_MS +
                (BASIC_READ_SECONDS + BASIC_ANSWER_SECONDS) * SECOND_IN_MS,
        );
    });

    it('spreads the source question and attaches specialist-scope timing fields', () => {
        const state = toQuestionState(specialistQuestion, START_MS);

        assert.equal(state.id, specialistQuestion.id);
        assert.equal(state.scope, 'specialist');
        assert.equal(state.startedAtMs, START_MS);
        assert.equal(state.readSeconds, 0);
        assert.equal(state.answerSeconds, SPECIALIST_TOTAL_SECONDS);
        assert.equal(
            state.deadlineAtMs,
            START_MS + SPECIALIST_TOTAL_SECONDS * SECOND_IN_MS,
        );
    });

    it('is consistent with getQuestionTiming and getQuestionDeadlineAtMs', () => {
        for (const question of [basicQuestion, specialistQuestion]) {
            const state = toQuestionState(question, START_MS);
            const timing = getQuestionTiming(question);

            assert.equal(state.readSeconds, timing.readSeconds);
            assert.equal(state.answerSeconds, timing.answerSeconds);
            assert.equal(
                state.deadlineAtMs,
                getQuestionDeadlineAtMs(question, START_MS),
            );
        }
    });
});
