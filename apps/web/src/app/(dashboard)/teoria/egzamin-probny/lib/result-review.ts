import type {
    ExamAnswerRecord,
    ExamQuestion,
    ExamSessionPayload,
} from '@/app/(dashboard)/teoria/lib/schemas';
import type { TheoryAnswerKey } from '@/lib/theory/schemas';

export type QuestionReviewStatus =
    'correct' | 'incorrect' | 'unanswered' | 'timed-out';

export interface QuestionReviewItem {
    question: ExamQuestion;
    questionNumber: number;
    answer: ExamAnswerRecord | null;
    selectedAnswer: TheoryAnswerKey | null;
    awardedPoints: number;
    status: QuestionReviewStatus;
}

/** A timed-out question is unanswered: an answer is final only once submitted before the deadline. */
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
