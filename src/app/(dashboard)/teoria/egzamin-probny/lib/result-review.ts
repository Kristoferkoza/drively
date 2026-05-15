import type {
    ExamAnswerKey,
    ExamAnswerRecord,
    ExamQuestion,
    ExamSessionPayload,
} from '@/app/(dashboard)/teoria/lib/exam-session.types';

export type QuestionReviewStatus =
    | 'correct'
    | 'incorrect'
    | 'unanswered'
    | 'timed-out';

export interface QuestionReviewItem {
    question: ExamQuestion;
    questionNumber: number;
    answer: ExamAnswerRecord | null;
    selectedAnswer: ExamAnswerKey | null;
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
    answer: ExamAnswerRecord | null,
): QuestionReviewStatus => {
    if (!answer) return 'unanswered';

    if (answer.timedOut) return 'timed-out';

    if (answer.selectedAnswer) {
        return answer.isCorrect ? 'correct' : 'incorrect';
    }

    return 'unanswered';
};

export const buildQuestionReviewItems = (
    session: ExamSessionPayload,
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
