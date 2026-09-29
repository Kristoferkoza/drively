import type { OfflineCatalog, OfflineQuestion } from './catalog';
import {
    NotEnoughOfflineQuestionsError,
    answerOfflineExam,
    drawOfflineExam,
    finishOfflineExam,
    offlineExamResult,
    syncOfflineExam,
    toExamSession,
    toUploadBody,
} from './exam';

jest.mock('expo-file-system', () => ({
    Directory: class {},
    File: class {},
    Paths: { document: '/documents' },
}));

const START = new Date('2026-08-21T10:00:00.000Z');

// A blueprint small enough to read, shaped like the ministry's: basic questions
// of three weights, then specialist ones.
const RULES: OfflineCatalog['exam'] = {
    blueprint: [
        { scope: 'basic', points: 3, count: 2 },
        { scope: 'basic', points: 1, count: 1 },
        { scope: 'specialist', points: 2, count: 1 },
    ],
    totalSeconds: 300,
    basicReadSeconds: 20,
    basicAnswerSeconds: 15,
    specialistTotalSeconds: 50,
    passScore: 6,
};

function question(
    id: string,
    scope: OfflineQuestion['scope'],
    points: number,
): OfflineQuestion {
    return {
        sourceQuestionId: id,
        scope,
        points,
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

function makeCatalog(questions: OfflineQuestion[]): OfflineCatalog {
    return {
        licenseCategory: 'B',
        releaseVersion: '2026-07',
        downloadedAt: START.toISOString(),
        questions,
        exam: RULES,
    };
}

const FULL_CATALOG = makeCatalog([
    question('b3-1', 'basic', 3),
    question('b3-2', 'basic', 3),
    question('b3-3', 'basic', 3),
    question('b1-1', 'basic', 1),
    question('s2-1', 'specialist', 2),
    question('s2-2', 'specialist', 2),
]);

// A predictable draw: always the first item still in the pool.
const firstEveryTime = () => 0;

describe('drawOfflineExam', () => {
    it('takes exactly what the blueprint asks for, basic questions first', () => {
        const session = drawOfflineExam(FULL_CATALOG, {
            now: START,
            random: firstEveryTime,
        });

        expect(session.questions.map((q) => q.sourceQuestionId)).toEqual([
            'b3-1',
            'b3-2',
            'b1-1',
            's2-1',
        ]);
        expect(session.status).toBe('in-progress');
        expect(session.currentIndex).toBe(0);
    });

    it('carries the accelerated mode into the timing, the session and the upload', () => {
        const session = drawOfflineExam(FULL_CATALOG, {
            now: START,
            random: firstEveryTime,
            accelerated: true,
        });

        const exam = toExamSession(session, START);
        expect(exam.accelerated).toBe(true);
        expect(exam.currentQuestion).toMatchObject({
            readSeconds: 0,
            answerSeconds: 35,
        });
        expect(toUploadBody(session).accelerated).toBe(true);
    });

    it('refuses to draw when the download cannot fill the blueprint', () => {
        const textOnly = makeCatalog([question('b1-1', 'basic', 1)]);

        expect(() =>
            drawOfflineExam(textOnly, { now: START, random: firstEveryTime }),
        ).toThrow(NotEnoughOfflineQuestionsError);
    });

    it('gives a basic question reading time and a specialist one a single stretch', () => {
        const session = drawOfflineExam(FULL_CATALOG, {
            now: START,
            random: firstEveryTime,
        });

        const basic = toExamSession(session, START).currentQuestion;
        expect(basic).toMatchObject({ readSeconds: 20, answerSeconds: 15 });
        // 20 + 15 seconds after the question started.
        expect(basic?.deadlineAt).toBe('2026-08-21T10:00:35.000Z');

        const atSpecialist = { ...session, currentIndex: 3 };
        expect(
            toExamSession(atSpecialist, START).currentQuestion,
        ).toMatchObject({ readSeconds: 0, answerSeconds: 50 });
    });
});

describe('answerOfflineExam', () => {
    const drawn = drawOfflineExam(FULL_CATALOG, {
        now: START,
        random: firstEveryTime,
    });

    it('awards the question points for the catalog answer and moves on', () => {
        const after = answerOfflineExam(
            drawn,
            'b3-1',
            'YES',
            new Date('2026-08-21T10:00:10.000Z'),
        );

        expect(after.answers).toHaveLength(1);
        expect(after.answers[0]).toMatchObject({
            questionId: 'b3-1',
            isCorrect: true,
            awardedPoints: 3,
            timedOut: false,
        });
        expect(after.currentIndex).toBe(1);
    });

    it('awards nothing for a wrong answer', () => {
        const after = answerOfflineExam(
            drawn,
            'b3-1',
            'NO',
            new Date('2026-08-21T10:00:10.000Z'),
        );

        expect(after.answers[0]).toMatchObject({
            isCorrect: false,
            awardedPoints: 0,
        });
    });

    it('ignores an answer to a question the clock already moved past', () => {
        // 40 s in, the first question's 35 s are gone.
        const late = new Date('2026-08-21T10:00:40.000Z');

        const after = answerOfflineExam(drawn, 'b3-1', 'YES', late);

        expect(after.answers[0]).toMatchObject({
            questionId: 'b3-1',
            timedOut: true,
            awardedPoints: 0,
        });
        expect(after.currentIndex).toBe(1);
    });

    it('finishes the exam after the last question', () => {
        let session = drawn;
        let at = START.getTime();
        for (const item of drawn.questions) {
            at += 5000;
            session = answerOfflineExam(
                session,
                item.sourceQuestionId,
                'YES',
                new Date(at),
            );
        }

        expect(session.status).toBe('finished');
        expect(offlineExamResult(session)).toMatchObject({
            score: 9,
            maxScore: 9,
            passScore: 6,
            passed: true,
            correctAnswers: 4,
            totalAnswers: 4,
        });
    });
});

describe('syncOfflineExam', () => {
    const drawn = drawOfflineExam(FULL_CATALOG, {
        now: START,
        random: firstEveryTime,
    });

    it('turns every deadline missed while the phone was away into an unanswered question', () => {
        // Well past the 300 s the whole exam gets.
        const later = new Date('2026-08-21T10:30:00.000Z');

        const session = syncOfflineExam(drawn, later);

        expect(session.status).not.toBe('in-progress');
        expect(session.answers.every((answer) => answer.timedOut)).toBe(true);
        expect(offlineExamResult(session).score).toBe(0);
    });

    it('leaves a session alone while its question still has time', () => {
        const session = syncOfflineExam(
            drawn,
            new Date('2026-08-21T10:00:10.000Z'),
        );

        expect(session).toBe(drawn);
    });
});

describe('finishOfflineExam', () => {
    it('counts every question not reached as unanswered', () => {
        const drawn = drawOfflineExam(FULL_CATALOG, {
            now: START,
            random: firstEveryTime,
        });
        const answered = answerOfflineExam(
            drawn,
            'b3-1',
            'YES',
            new Date('2026-08-21T10:00:10.000Z'),
        );

        const finished = finishOfflineExam(
            answered,
            new Date('2026-08-21T10:00:20.000Z'),
        );

        expect(finished.status).toBe('finished');
        expect(finished.answers).toHaveLength(4);
        expect(offlineExamResult(finished)).toMatchObject({
            score: 3,
            correctAnswers: 1,
            totalAnswers: 4,
        });
    });
});

describe('toExamSession', () => {
    const drawn = drawOfflineExam(FULL_CATALOG, {
        now: START,
        random: firstEveryTime,
    });

    it('withholds correctness until the exam is over, as the server does', () => {
        const answered = answerOfflineExam(
            drawn,
            'b3-1',
            'YES',
            new Date('2026-08-21T10:00:10.000Z'),
        );

        const view = toExamSession(
            answered,
            new Date('2026-08-21T10:00:11.000Z'),
        );

        expect(view.answers[0]?.isCorrect).toBeUndefined();
        expect(view.reviewQuestions).toBeNull();
        expect(view.result).toBeNull();
    });

    it('hands over the review and the result once it is', () => {
        const finished = finishOfflineExam(
            drawn,
            new Date('2026-08-21T10:00:20.000Z'),
        );

        const view = toExamSession(
            finished,
            new Date('2026-08-21T10:00:21.000Z'),
        );

        expect(view.currentQuestion).toBeNull();
        expect(view.reviewQuestions).toHaveLength(4);
        expect(view.reviewQuestions?.[0]).toMatchObject({
            sourceQuestionId: 'b3-1',
            correctAnswer: 'YES',
        });
        expect(view.result).toMatchObject({ score: 0, passed: false });
        expect(view.answers[0]?.isCorrect).toBe(false);
    });

    it('ends the whole exam at the total time the rules allow', () => {
        expect(toExamSession(drawn, START).globalDeadlineAt).toBe(
            '2026-08-21T10:05:00.000Z',
        );
    });
});
