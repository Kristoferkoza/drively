import type {
    TheoryPracticeResult,
    TheoryPracticeResultQuestion,
    TheoryPracticeResultSummaryItem,
} from './types';
import { TheoryPracticeResultReviewItem } from './TheoryPracticeResultReviewItem';

interface TheoryPracticeResultReviewListProps<
    TQuestion extends TheoryPracticeResultQuestion<TAnswer>,
    TAnswer extends string,
    TResult extends TheoryPracticeResult<TAnswer>,
> {
    items: TheoryPracticeResultSummaryItem<TQuestion, TAnswer, TResult>[];
}

export const TheoryPracticeResultReviewList = <
    TQuestion extends TheoryPracticeResultQuestion<TAnswer>,
    TAnswer extends string,
    TResult extends TheoryPracticeResult<TAnswer>,
>({ items }: TheoryPracticeResultReviewListProps<TQuestion, TAnswer, TResult>) => (
    <div className="space-y-3">
        {items.map((item, index) => (
            <TheoryPracticeResultReviewItem
                key={item.question.sourceQuestionId}
                item={item}
                index={index}
                totalAnswers={items.length}
            />
        ))}
    </div>
);
