import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getGlobalRemainingMs,
    getPhaseRemainingMs,
    getQuestionPhase,
    getQuestionRemainingMs,
    getQuestionTimingLabel,
} from '@/app/(dashboard)/teoria/lib/exam-session-clock';
import type { ExamQuestionState } from '@/app/(dashboard)/teoria/lib/exam-session-types';

const SECOND_IN_MS = 1000;
const START_MS = 1_000_000;

// The timing a question carries is the server's; these are the values it sends.
const serverQuestion = (
    readSeconds: number,
    answerSeconds: number,
): ExamQuestionState => ({
    id: 'q-basic',
    scope: 'basic',
    points: 2,
    text: 'Czy wolno przekroczyć linię ciągłą?',
    options: [
        { key: 'YES', label: 'Tak' },
        { key: 'NO', label: 'Nie' },
    ],
    startedAtMs: START_MS,
    readSeconds,
    answerSeconds,
    deadlineAtMs: START_MS + (readSeconds + answerSeconds) * SECOND_IN_MS,
});

const basic = serverQuestion(20, 15);
const accelerated = serverQuestion(0, 35);
const specialist = { ...serverQuestion(0, 50), scope: 'specialist' as const };

describe('getQuestionTimingLabel', () => {
    it('describes the timing the server gave the question', () => {
        assert.equal(
            getQuestionTimingLabel(basic),
            '20 s na zapoznanie + 15 s na odpowiedź',
        );
        assert.equal(
            getQuestionTimingLabel(specialist),
            '50 s na przeczytanie i odpowiedź',
        );
    });

    it('drops the reading phase from the label in the accelerated mode', () => {
        assert.equal(
            getQuestionTimingLabel(accelerated),
            '35 s na przeczytanie i odpowiedź',
        );
    });
});

describe('getGlobalRemainingMs', () => {
    const globalDeadlineAtMs = START_MS + 1500 * SECOND_IN_MS;

    it('returns the time left before the deadline', () => {
        assert.equal(
            getGlobalRemainingMs({ globalDeadlineAtMs }, START_MS),
            1500 * SECOND_IN_MS,
        );
    });

    it('never goes below 0 at or past the deadline', () => {
        assert.equal(
            getGlobalRemainingMs({ globalDeadlineAtMs }, globalDeadlineAtMs),
            0,
        );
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
    it('returns 0 when there is no question', () => {
        assert.equal(getQuestionRemainingMs(null, START_MS), 0);
    });

    it('counts down to the deadline the server gave and stops at 0', () => {
        assert.equal(
            getQuestionRemainingMs(basic, START_MS),
            35 * SECOND_IN_MS,
        );
        assert.equal(getQuestionRemainingMs(basic, basic.deadlineAtMs), 0);
        assert.equal(
            getQuestionRemainingMs(basic, basic.deadlineAtMs + 5000),
            0,
        );
    });
});

describe('getQuestionPhase', () => {
    it('returns "expired" when there is no question', () => {
        assert.equal(getQuestionPhase(null, START_MS), 'expired');
    });

    it('reads a basic question first, then opens the answers', () => {
        assert.equal(getQuestionPhase(basic, START_MS), 'read');
        assert.equal(
            getQuestionPhase(basic, START_MS + 19 * SECOND_IN_MS),
            'read',
        );
        assert.equal(
            getQuestionPhase(basic, START_MS + 20 * SECOND_IN_MS),
            'answer',
        );
        assert.equal(getQuestionPhase(basic, basic.deadlineAtMs - 1), 'answer');
    });

    it('opens the answers at once in the accelerated mode', () => {
        assert.equal(getQuestionPhase(accelerated, START_MS), 'answer');
        assert.equal(
            getQuestionPhase(accelerated, accelerated.deadlineAtMs - 1),
            'answer',
        );
    });

    it('opens the answers at once for a specialist question', () => {
        assert.equal(getQuestionPhase(specialist, START_MS), 'answer');
    });

    it('expires at the deadline and stays expired', () => {
        assert.equal(getQuestionPhase(basic, basic.deadlineAtMs), 'expired');
        assert.equal(
            getQuestionPhase(basic, basic.deadlineAtMs + 5000),
            'expired',
        );
    });
});

describe('getPhaseRemainingMs', () => {
    it('counts the reading phase down to its own end', () => {
        const nowMs = START_MS + 5 * SECOND_IN_MS;

        assert.equal(
            getPhaseRemainingMs(basic, 'read', nowMs),
            15 * SECOND_IN_MS,
        );
    });

    it('counts the answer phase down to the question deadline', () => {
        const nowMs = START_MS + 25 * SECOND_IN_MS;

        assert.equal(
            getPhaseRemainingMs(basic, 'answer', nowMs),
            10 * SECOND_IN_MS,
        );
        assert.equal(
            getPhaseRemainingMs(accelerated, 'answer', START_MS),
            35 * SECOND_IN_MS,
        );
    });

    it('returns 0 once expired or without a question', () => {
        assert.equal(
            getPhaseRemainingMs(basic, 'expired', basic.deadlineAtMs + 1000),
            0,
        );
        assert.equal(getPhaseRemainingMs(null, 'read', START_MS), 0);
        assert.equal(getPhaseRemainingMs(null, 'answer', START_MS), 0);
    });
});
