import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { examSessionPayloadSchema } from '@/app/(dashboard)/teoria/lib/exam-session.schemas';

// L26-HYG-07 slice 2/2. `examSessionClient` used to read every exam response as
// `(await response.json()) as ExamSessionPayload`. Both payloads below were
// captured from the running route on 2026-08-04, trimmed to one question and one
// answer with every field name and type left exactly as produced. They are not
// invented: the second one is the reason this slice exists.

const IN_PROGRESS = {
    sessionId: '63e01ee4-d52e-4204-a4d8-d9b1ed33308f',
    licenseCategory: 'B',
    status: 'in-progress',
    currentIndex: 0,
    totalQuestions: 32,
    startedAtMs: 1785873504384,
    serverNowMs: 1785873505565,
    globalDeadlineAtMs: 1785875004384,
    currentQuestion: {
        id: '59f463d4-62c9-451e-a9d1-7b41eff2bd37',
        scope: 'basic',
        points: 1,
        text: 'Czy ten znak informuje Cię, że na najbliższym skrzyżowaniu masz obowiązek jechać prosto?',
        options: [
            { key: 'YES', label: 'Tak' },
            { key: 'NO', label: 'Nie' },
        ],
        startedAtMs: 1785873504384,
        readSeconds: 20,
        answerSeconds: 15,
        deadlineAtMs: 1785873539384,
    },
    answers: [],
    reviewQuestions: null,
    result: null,
};

// What the public "finish" route really returned before this slice: Django's own
// shape, untranslated, while its seven sibling routes translated theirs.
const DJANGO_SHAPE_ON_FINISH = {
    sessionId: '63e01ee4-d52e-4204-a4d8-d9b1ed33308f',
    licenseCategory: 'B',
    status: 'finished',
    currentIndex: 32,
    totalQuestions: 32,
    startedAt: '2026-08-04T19:58:24.384011+00:00',
    serverNow: '2026-08-04T19:58:25.774876+00:00',
    globalDeadlineAt: '2026-08-04T20:23:24.384011+00:00',
    currentQuestion: null,
    answers: [
        {
            questionId: '59f463d4-62c9-451e-a9d1-7b41eff2bd37',
            selectedAnswer: null,
            timedOut: false,
            isCorrect: false,
            awardedPoints: 0,
        },
    ],
    reviewQuestions: null,
    result: {
        score: 0,
        maxScore: 74,
        passScore: 68,
        passed: false,
        correctAnswers: 0,
        totalAnswers: 32,
    },
};

const FINISHED = {
    ...DJANGO_SHAPE_ON_FINISH,
    startedAt: undefined,
    serverNow: undefined,
    globalDeadlineAt: undefined,
    startedAtMs: 1785873504384,
    serverNowMs: 1785873505774,
    globalDeadlineAtMs: 1785875004384,
};

describe('examSessionPayloadSchema', () => {
    it('accepts a session in progress exactly as the route produces it', () => {
        const parsed = examSessionPayloadSchema.safeParse(IN_PROGRESS);
        assert.equal(
            parsed.success,
            true,
            JSON.stringify(parsed.error?.issues),
        );
    });

    it('accepts a finished session, with a result and no current question', () => {
        const parsed = examSessionPayloadSchema.safeParse(FINISHED);
        assert.equal(
            parsed.success,
            true,
            JSON.stringify(parsed.error?.issues),
        );
    });

    // The defect itself. Before this slice the client cast this straight to
    // `ExamSessionPayload`, so `startedAtMs` and its two neighbours were
    // `undefined` behind a type that promises numbers, and nothing said a word.
    it('refuses Django’s own shape, which one route used to pass through raw', () => {
        const parsed = examSessionPayloadSchema.safeParse(
            DJANGO_SHAPE_ON_FINISH,
        );
        assert.equal(parsed.success, false);

        const missing = parsed.error?.issues.map((issue) =>
            issue.path.join('.'),
        );
        assert.deepEqual(missing?.sort(), [
            'globalDeadlineAtMs',
            'startedAtMs',
        ]);
    });

    it('normalises a null category to undefined instead of letting it travel', () => {
        // Django sends the category id, which is nullable there, and the hand
        // written type said `string | undefined`.
        const parsed = examSessionPayloadSchema.parse({
            ...IN_PROGRESS,
            licenseCategory: null,
        });
        assert.equal(parsed.licenseCategory, undefined);
    });

    it('keeps the three point values the official catalogue actually uses', () => {
        // Measured over 3569 imported questions: only 1, 2 and 3 occur, and the
        // values are statutory rather than a product choice.
        for (const points of [1, 2, 3]) {
            const parsed = examSessionPayloadSchema.safeParse({
                ...IN_PROGRESS,
                currentQuestion: { ...IN_PROGRESS.currentQuestion, points },
            });
            assert.equal(parsed.success, true, `points=${points}`);
        }

        const parsed = examSessionPayloadSchema.safeParse({
            ...IN_PROGRESS,
            currentQuestion: { ...IN_PROGRESS.currentQuestion, points: 4 },
        });
        assert.equal(parsed.success, false, 'points=4 should not pass');
    });

    it('rejects a status outside the session lifecycle', () => {
        const parsed = examSessionPayloadSchema.safeParse({
            ...IN_PROGRESS,
            status: 'paused',
        });
        assert.equal(parsed.success, false);
    });
});
