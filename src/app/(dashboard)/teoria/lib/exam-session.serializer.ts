import { MAX_SCORE, PASS_SCORE } from './exam-session.constants';
import type { StoredSession } from './exam-session.store';
import type {
    ExamResult,
    ExamSessionPayload,
} from './exam-session.types';
import { getGlobalDeadlineAtMs, toQuestionState } from './exam-session.clock';

function buildResult(session: StoredSession): ExamResult {
    const score = session.answers.reduce(
        (sum, answer) => sum + answer.awardedPoints,
        0,
    );

    const correctAnswers = session.answers.filter(
        (answer) => answer.isCorrect,
    ).length;

    return {
        score,
        maxScore: MAX_SCORE,
        passScore: PASS_SCORE,
        passed: score >= PASS_SCORE,
        correctAnswers,
        totalAnswers: session.questions.length,
    };
}

export function serializeSession(
    session: StoredSession,
): ExamSessionPayload {
    const currentQuestion = session.questions[session.currentIndex] ?? null;

    return {
        sessionId: session.id,
        status: session.status,
        currentIndex: session.currentIndex,
        totalQuestions: session.questions.length,
        startedAtMs: session.startedAtMs,
        globalDeadlineAtMs: getGlobalDeadlineAtMs(session),
        currentQuestion:
            session.status === 'in-progress' && currentQuestion
                ? toQuestionState(
                      currentQuestion,
                      session.currentQuestionStartedAtMs,
                  )
                : null,
        answers: session.answers,
        reviewQuestions:
            session.status === 'in-progress' ? undefined : session.questions,
        result: session.status === 'in-progress' ? null : buildResult(session),
    };
}
