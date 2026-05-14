import type {
    MockExamAnswerKey,
    MockExamAnswerRecord,
    MockExamQuestion,
    MockExamSessionPayload,
} from '@/app/(dashboard)/teoria/lib/mock-exam.types';

export type QuestionReviewStatus =
    | 'correct'
    | 'incorrect'
    | 'unanswered'
    | 'timed-out';

export interface QuestionReviewItem {
    question: MockExamQuestion;
    questionNumber: number;
    answer: MockExamAnswerRecord | null;
    selectedAnswer: MockExamAnswerKey | null;
    awardedPoints: number;
    status: QuestionReviewStatus;
}

/**
 * Returns the review status shown in the result screen. A timed-out question is
 * always treated as unanswered, even if the user had an option highlighted in
 * the client when the timer expired. The answer is only final after it is
 * submitted before the question deadline.
 */
const getQuestionStatus = (
    answer: MockExamAnswerRecord | null,
): QuestionReviewStatus => {
    if (!answer) return 'unanswered';

    if (answer.timedOut) return 'timed-out';

    if (answer.selectedAnswer) {
        return answer.isCorrect ? 'correct' : 'incorrect';
    }

    return 'unanswered';
};

export const getReadableAnswer = (answer: MockExamAnswerKey | null) => {
    if (!answer) return 'Brak odpowiedzi';

    if (answer === 'TAK') return 'Tak';

    if (answer === 'NIE') return 'Nie';

    return answer;
};

export const getAnswerTitle = (answer: MockExamAnswerKey) => {
    if (answer === 'TAK' || answer === 'NIE') {
        return getReadableAnswer(answer);
    }

    return `Wariant ${answer}`;
};

export const buildQuestionReviewItems = (
    session: MockExamSessionPayload,
): QuestionReviewItem[] => {
    const questions = session.reviewQuestions ?? [];
    const answersByQuestionId = new Map(
        session.answers.map((answer) => [answer.questionId, answer]),
    );

    return questions.map((question, index) => {
        const answer = answersByQuestionId.get(question.id) ?? null;

        return {
            question,
            questionNumber: index + 1,
            answer,
            selectedAnswer: answer?.selectedAnswer ?? null,
            awardedPoints: answer?.awardedPoints ?? 0,
            status: getQuestionStatus(answer),
        };
    });
};
