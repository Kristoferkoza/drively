import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { ExamRules } from './api';
import type { OfflineQuestion } from './catalog';
import {
    offlineExamResult,
    syncOfflineExam,
    toExamSession,
    type OfflineExamSession,
} from './exam';

jest.mock('expo-file-system', () => ({
    Directory: class {},
    File: class {},
    Paths: { document: '/documents' },
}));

type ParityVectors = {
    rules: ExamRules;
    acceleratedReadSeconds: Record<OfflineQuestion['scope'], number>;
    questionSeconds: Record<OfflineQuestion['scope'], number>;
    maxScore: number;
    results: {
        name: string;
        awardedPoints: number[];
        score: number;
        passed: boolean;
    }[];
};

// The same file the backend tests read, so a rule changed on one side fails the other.
const VECTORS = JSON.parse(
    readFileSync(
        join(
            __dirname,
            '..',
            '..',
            '..',
            '..',
            '..',
            'backend',
            'tests',
            'theory',
            'exam_parity_vectors.json',
        ),
        'utf8',
    ),
) as ParityVectors;

const START = new Date('2026-08-21T10:00:00.000Z');

function question(
    id: string,
    scope: OfflineQuestion['scope'],
): OfflineQuestion {
    return {
        sourceQuestionId: id,
        scope,
        points: 1,
        category: 'road-rules',
        text: `Pytanie ${id}`,
        correctAnswer: 'YES',
        explanation: '',
        options: [
            { key: 'YES', label: 'Tak' },
            { key: 'NO', label: 'Nie' },
        ],
        media: null,
    };
}

function session(
    questions: OfflineQuestion[],
    awardedPoints: number[] = [],
): OfflineExamSession {
    return {
        sessionId: 'offline-parity',
        licenseCategory: 'B',
        releaseVersion: '2026-07',
        status: 'in-progress',
        startedAt: START.toISOString(),
        finishedAt: null,
        currentIndex: awardedPoints.length,
        currentQuestionStartedAt: START.toISOString(),
        questions,
        answers: awardedPoints.map((points, index) => ({
            questionId: questions[index]?.sourceQuestionId ?? '',
            selectedAnswer: points > 0 ? 'YES' : null,
            timedOut: false,
            isCorrect: points > 0,
            awardedPoints: points,
            answeredAt: START.toISOString(),
        })),
        rules: VECTORS.rules,
    };
}

describe('offline exam parity with the backend', () => {
    it.each(['basic', 'specialist'] as const)(
        'gives a %s question exactly the time the vectors give it',
        (scope) => {
            const seconds = VECTORS.questionSeconds[scope];
            const exam = session([
                question('first', scope),
                question('second', scope),
            ]);

            const justBefore = syncOfflineExam(
                exam,
                new Date(START.getTime() + seconds * 1000 - 1),
            );
            const onTime = syncOfflineExam(
                exam,
                new Date(START.getTime() + seconds * 1000),
            );

            expect(justBefore.answers).toHaveLength(0);
            expect(onTime.answers).toHaveLength(1);
            expect(onTime.answers[0]?.timedOut).toBe(true);
        },
    );

    it.each(['basic', 'specialist'] as const)(
        'drops the reading of a %s question in the accelerated mode and keeps its total',
        (scope) => {
            const exam = {
                ...session([
                    question('first', scope),
                    question('second', scope),
                ]),
                accelerated: true,
            };

            const current = toExamSession(exam, START).currentQuestion;
            const onTime = syncOfflineExam(
                exam,
                new Date(
                    START.getTime() + VECTORS.questionSeconds[scope] * 1000,
                ),
            );

            expect(current?.readSeconds).toBe(
                VECTORS.acceleratedReadSeconds[scope],
            );
            expect(
                (current?.readSeconds ?? 0) + (current?.answerSeconds ?? 0),
            ).toBe(VECTORS.questionSeconds[scope]);
            expect(onTime.answers).toHaveLength(1);
        },
    );

    it.each(VECTORS.results.map((result) => [result.name, result] as const))(
        'scores "%s" the way the backend does',
        (_name, expected) => {
            const questions = expected.awardedPoints.map((_, index) =>
                question(`q${index}`, 'basic'),
            );

            const result = offlineExamResult(
                session(questions, expected.awardedPoints),
            );

            expect(result.score).toBe(expected.score);
            expect(result.passed).toBe(expected.passed);
            expect(result.maxScore).toBe(VECTORS.maxScore);
        },
    );
});
