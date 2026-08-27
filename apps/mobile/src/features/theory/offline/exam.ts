import type { AnswerKey, ExamSession } from '../api';
import type { ExamRules, OfflineExamUploadBody } from './api';
import { sample, type OfflineCatalog, type OfflineQuestion } from './catalog';

/**
 * Raised when the downloaded package cannot fill the blueprint.
 *
 * This is the ordinary consequence of downloading text only: the three-point
 * questions are the situational ones, and a situational question without its
 * clip is not offered offline at all. The screen turns it into an invitation to
 * download the pictures and the clips.
 */
export class NotEnoughOfflineQuestionsError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'NotEnoughOfflineQuestionsError';
    }
}

type OfflineExamAnswer = {
    questionId: string;
    selectedAnswer: string | null;
    timedOut: boolean;
    isCorrect: boolean;
    awardedPoints: number;
    answeredAt: string;
};

/**
 * An exam being taken with no network, snapshot and all.
 *
 * The server guarantees that editing a question does not change an exam already
 * asked, by freezing a snapshot in the database. Offline the same guarantee
 * comes from the phone keeping the questions it drew, which is also exactly what
 * a later upload has to carry.
 */
export type OfflineExamSession = {
    sessionId: string;
    licenseCategory: string;
    releaseVersion: string;
    status: 'in-progress' | 'finished' | 'expired';
    startedAt: string;
    finishedAt: string | null;
    currentIndex: number;
    currentQuestionStartedAt: string;
    questions: OfflineQuestion[];
    answers: OfflineExamAnswer[];
    rules: ExamRules;
};

const ms = (iso: string) => Date.parse(iso);

function questionSeconds(
    scope: OfflineQuestion['scope'],
    rules: ExamRules,
): { readSeconds: number; answerSeconds: number } {
    // Mirrors get_question_timing: a basic question is read then answered, a
    // specialist one gets a single stretch of time.
    return scope === 'basic'
        ? {
              readSeconds: rules.basicReadSeconds,
              answerSeconds: rules.basicAnswerSeconds,
          }
        : { readSeconds: 0, answerSeconds: rules.specialistTotalSeconds };
}

function globalDeadline(session: OfflineExamSession): number {
    return ms(session.startedAt) + session.rules.totalSeconds * 1000;
}

function questionDeadline(session: OfflineExamSession): number {
    const question = session.questions[session.currentIndex];
    if (!question) {
        return globalDeadline(session);
    }
    const { readSeconds, answerSeconds } = questionSeconds(
        question.scope,
        session.rules,
    );
    const own =
        ms(session.currentQuestionStartedAt) +
        (readSeconds + answerSeconds) * 1000;
    return Math.min(own, globalDeadline(session));
}

function maxScoreFor(rules: ExamRules): number {
    return rules.blueprint.reduce(
        (total, entry) => total + entry.points * entry.count,
        0,
    );
}

/**
 * Draw an exam from the downloaded package, by the blueprint the manifest gave.
 *
 * Mirrors get_active_questions_for_blueprint: sample each (scope, points) group,
 * then shuffle the basic and specialist halves separately so the basic ones come
 * first, as they do in the state exam.
 */
export function drawOfflineExam(
    catalog: OfflineCatalog,
    {
        now = new Date(),
        random = Math.random,
    }: { now?: Date; random?: () => number } = {},
): OfflineExamSession {
    const drawn: OfflineQuestion[] = [];

    for (const entry of catalog.exam.blueprint) {
        const pool = catalog.questions.filter(
            (question) =>
                question.scope === entry.scope &&
                question.points === entry.points,
        );
        if (pool.length < entry.count) {
            throw new NotEnoughOfflineQuestionsError(
                `The download has ${pool.length} ${entry.scope} questions worth ${entry.points} points, the blueprint needs ${entry.count}.`,
            );
        }
        drawn.push(...sample(pool, entry.count, random));
    }

    const questions = [
        ...sample(
            drawn.filter((question) => question.scope === 'basic'),
            drawn.length,
            random,
        ),
        ...sample(
            drawn.filter((question) => question.scope === 'specialist'),
            drawn.length,
            random,
        ),
    ];

    const stamp = now.toISOString();
    return {
        // Generated here so a later upload can be repeated without creating a
        // second attempt; nothing about it needs to be unguessable.
        sessionId: `offline-${now.getTime()}-${Math.floor(random() * 1e9).toString(36)}`,
        licenseCategory: catalog.licenseCategory,
        releaseVersion: catalog.releaseVersion,
        status: 'in-progress',
        startedAt: stamp,
        finishedAt: null,
        currentIndex: 0,
        currentQuestionStartedAt: stamp,
        questions,
        answers: [],
        rules: catalog.exam,
    };
}

/**
 * Catch the session up with the clock, the way the server does on every read.
 *
 * A phone that was put in a pocket mid-exam comes back with several deadlines
 * already gone; each one becomes an unanswered question, exactly as it would
 * online.
 */
export function syncOfflineExam(
    session: OfflineExamSession,
    now: Date,
): OfflineExamSession {
    if (session.status !== 'in-progress') {
        return session;
    }

    let current = session;
    const limit = globalDeadline(session);

    while (current.status === 'in-progress') {
        if (current.currentIndex >= current.questions.length) {
            current = markFinished(current, 'finished', now);
            break;
        }

        const deadline = questionDeadline(current);
        if (now.getTime() < deadline) {
            break;
        }

        const question = current.questions[current.currentIndex];
        current = {
            ...current,
            answers: [
                ...current.answers,
                {
                    questionId: question.sourceQuestionId,
                    selectedAnswer: null,
                    timedOut: true,
                    isCorrect: false,
                    awardedPoints: 0,
                    answeredAt: new Date(deadline).toISOString(),
                },
            ],
            currentIndex: current.currentIndex + 1,
            currentQuestionStartedAt: new Date(deadline).toISOString(),
        };

        if (current.currentIndex >= current.questions.length) {
            current = markFinished(current, 'finished', now);
        } else if (deadline >= limit) {
            current = markFinished(current, 'expired', now);
        }
    }

    return current;
}

/**
 * Record one answer.
 *
 * A question id that no longer matches the current one means the clock moved on
 * while the answer was being tapped; the caught-up session is the answer, which
 * is what the online client does when the server reports a stale question.
 */
export function answerOfflineExam(
    session: OfflineExamSession,
    questionId: string,
    selectedAnswer: AnswerKey | null,
    now: Date,
): OfflineExamSession {
    const current = syncOfflineExam(session, now);
    if (current.status !== 'in-progress') {
        return current;
    }

    const question = current.questions[current.currentIndex];
    if (!question || question.sourceQuestionId !== questionId) {
        return current;
    }

    const isCorrect = selectedAnswer === question.correctAnswer;
    const answered: OfflineExamSession = {
        ...current,
        answers: [
            ...current.answers,
            {
                questionId: question.sourceQuestionId,
                selectedAnswer,
                timedOut: false,
                isCorrect,
                awardedPoints: isCorrect ? question.points : 0,
                answeredAt: now.toISOString(),
            },
        ],
        currentIndex: current.currentIndex + 1,
        currentQuestionStartedAt: now.toISOString(),
    };

    return answered.currentIndex >= answered.questions.length
        ? markFinished(answered, 'finished', now)
        : answered;
}

/** End the attempt early: every question not reached counts as unanswered. */
export function finishOfflineExam(
    session: OfflineExamSession,
    now: Date,
): OfflineExamSession {
    if (session.status !== 'in-progress') {
        return session;
    }

    const missing = session.questions
        .slice(session.answers.length)
        .map((question) => ({
            questionId: question.sourceQuestionId,
            selectedAnswer: null,
            timedOut: false,
            isCorrect: false,
            awardedPoints: 0,
            answeredAt: now.toISOString(),
        }));

    return markFinished(
        {
            ...session,
            answers: [...session.answers, ...missing],
            currentIndex: session.questions.length,
        },
        'finished',
        now,
    );
}

function markFinished(
    session: OfflineExamSession,
    status: 'finished' | 'expired',
    now: Date,
): OfflineExamSession {
    return {
        ...session,
        status,
        finishedAt: session.finishedAt ?? now.toISOString(),
    };
}

export function offlineExamResult(session: OfflineExamSession) {
    const score = session.answers.reduce(
        (total, answer) => total + answer.awardedPoints,
        0,
    );
    return {
        score,
        maxScore: maxScoreFor(session.rules),
        passScore: session.rules.passScore,
        passed: score >= session.rules.passScore,
        correctAnswers: session.answers.filter((answer) => answer.isCorrect)
            .length,
        totalAnswers: session.questions.length,
    };
}

/**
 * Render the local session in the shape the exam screens already read.
 *
 * The runner, the countdown and the result view were written against the
 * server's payload; giving them the same object is what lets an offline exam
 * reuse all three instead of growing a second copy of the exam UI.
 */
export function toExamSession(
    session: OfflineExamSession,
    now: Date,
): ExamSession {
    const finished = session.status !== 'in-progress';
    const question = session.questions[session.currentIndex];
    const timing = question
        ? questionSeconds(question.scope, session.rules)
        : null;

    return {
        sessionId: session.sessionId,
        licenseCategory: session.licenseCategory,
        status: session.status,
        currentIndex: session.currentIndex,
        totalQuestions: session.questions.length,
        startedAt: session.startedAt,
        serverNow: now.toISOString(),
        globalDeadlineAt: new Date(globalDeadline(session)).toISOString(),
        currentQuestion:
            finished || !question || !timing
                ? null
                : {
                      id: question.sourceQuestionId,
                      sourceQuestionId: question.sourceQuestionId,
                      scope: question.scope,
                      points: question.points,
                      text: question.text,
                      options: question.options,
                      media: question.media,
                      startedAt: session.currentQuestionStartedAt,
                      readSeconds: timing.readSeconds,
                      answerSeconds: timing.answerSeconds,
                      deadlineAt: new Date(
                          questionDeadline(session),
                      ).toISOString(),
                  },
        answers: session.answers.map((answer) => ({
            questionId: answer.questionId,
            selectedAnswer: answer.selectedAnswer,
            timedOut: answer.timedOut,
            // Withheld until the exam ends, as the server withholds it.
            isCorrect: finished ? answer.isCorrect : undefined,
            awardedPoints: finished ? answer.awardedPoints : undefined,
        })),
        reviewQuestions: finished
            ? session.questions.map((entry) => ({
                  sourceQuestionId: entry.sourceQuestionId,
                  scope: entry.scope,
                  points: entry.points,
                  text: entry.text,
                  options: entry.options,
                  media: entry.media,
                  correctAnswer: entry.correctAnswer,
                  explanation: entry.explanation,
              }))
            : null,
        result: finished ? offlineExamResult(session) : null,
    };
}

/**
 * The attempt as the server needs to receive it: answers and times, no score.
 *
 * The identifier is the one the draw generated, so a repeated send lands on the
 * same attempt rather than a second one.
 */
export function toUploadBody(
    session: OfflineExamSession,
): OfflineExamUploadBody {
    return {
        clientSessionId: session.sessionId,
        licenseCategory: session.licenseCategory,
        startedAt: session.startedAt,
        finishedAt: session.finishedAt ?? session.startedAt,
        answers: session.answers.map((answer) => ({
            sourceQuestionId: answer.questionId,
            selectedAnswer: answer.selectedAnswer,
            timedOut: answer.timedOut,
            answeredAt: answer.answeredAt,
        })),
    };
}
