import { calculatePercent } from '@/lib/formatters/number';

import type {
    TheoryPracticeResult,
    TheoryPracticeResultQuestion,
    TheoryPracticeResultSummaryItem,
} from './types';

export const getTheoryPracticeSummary = <
    TQuestion extends TheoryPracticeResultQuestion<TAnswer>,
    TAnswer extends string,
    TResult extends TheoryPracticeResult<TAnswer>,
>(
    items: TheoryPracticeResultSummaryItem<TQuestion, TAnswer, TResult>[],
) => {
    const correctAnswers = items.filter((item) => item.result.isCorrect).length;
    const totalAnswers = items.length;
    const score = calculatePercent(correctAnswers, totalAnswers);

    return {
        correctAnswers,
        totalAnswers,
        score,
        hasMistakes: correctAnswers < totalAnswers,
    };
};
