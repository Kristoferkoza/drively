export interface TheoryPracticeFlowQuestion {
    sourceQuestionId: string;
}

export interface TheoryPracticeFlowResult {
    isCorrect: boolean;
}

export type TheoryPracticeFlowMode<TResult extends TheoryPracticeFlowResult> =
    | {
          type: 'feedback';
          shouldRemoveQuestion: (result: TResult) => boolean;
      }
    | { type: 'summary' };

export interface TheoryPracticeReviewItem<
    TQuestion extends TheoryPracticeFlowQuestion,
    TResult extends TheoryPracticeFlowResult,
> {
    question: TQuestion;
    result: TResult;
}

interface GetPracticeProgressLabelOptions<
    TQuestion extends TheoryPracticeFlowQuestion,
> {
    currentQuestion: TQuestion | null;
    currentIndex: number;
    totalQuestions: number;
}

interface GetNextFeedbackQuestionsOptions<
    TQuestion extends TheoryPracticeFlowQuestion,
    TResult extends TheoryPracticeFlowResult,
> {
    questions: TQuestion[];
    currentIndex: number;
    currentQuestion: TQuestion;
    result: TResult;
    shouldRemoveQuestion: (result: TResult) => boolean;
}

interface NextFeedbackQuestions<TQuestion extends TheoryPracticeFlowQuestion> {
    questions: TQuestion[];
    currentIndex: number;
}

export const getPracticeProgressLabel = <
    TQuestion extends TheoryPracticeFlowQuestion,
>({
    currentQuestion,
    currentIndex,
    totalQuestions,
}: GetPracticeProgressLabelOptions<TQuestion>): string => {
    if (!currentQuestion) return 'Brak pytań';
    return `${currentIndex + 1} z ${totalQuestions}`;
};

// Counts the quiz's own list, the one the progress label reads, not the count the page loaded with.
export const getMistakesQuizHeading = (remainingQuestions: number) =>
    remainingQuestions > 0
        ? `Quiz z błędów (${remainingQuestions})`
        : 'Quiz z błędów';

export const getNextFeedbackQuestions = <
    TQuestion extends TheoryPracticeFlowQuestion,
    TResult extends TheoryPracticeFlowResult,
>({
    questions,
    currentIndex,
    currentQuestion,
    result,
    shouldRemoveQuestion,
}: GetNextFeedbackQuestionsOptions<
    TQuestion,
    TResult
>): NextFeedbackQuestions<TQuestion> => {
    if (shouldRemoveQuestion(result)) {
        const nextQuestions = questions.filter(
            (question) =>
                question.sourceQuestionId !== currentQuestion.sourceQuestionId,
        );

        return {
            questions: nextQuestions,
            currentIndex: Math.min(
                currentIndex,
                Math.max(nextQuestions.length - 1, 0),
            ),
        };
    }

    if (questions.length <= 1) {
        return { questions, currentIndex };
    }

    const remainingQuestions = questions.filter(
        (_question, index) => index !== currentIndex,
    );
    const nextQuestions = [...remainingQuestions, currentQuestion];

    return {
        questions: nextQuestions,
        currentIndex: Math.min(currentIndex, nextQuestions.length - 1),
    };
};
