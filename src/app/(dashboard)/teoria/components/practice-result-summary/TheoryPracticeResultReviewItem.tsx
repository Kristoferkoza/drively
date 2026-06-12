import { CheckCircle2, XCircle } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Badge } from '@/components/ui/badge';

import { getTheoryQuestionAnswerLabel } from '../../lib/question-format';
import type {
    TheoryPracticeResult,
    TheoryPracticeResultQuestion,
    TheoryPracticeResultSummaryItem,
} from './types';

interface TheoryPracticeResultReviewItemProps<
    TQuestion extends TheoryPracticeResultQuestion<TAnswer>,
    TAnswer extends string,
    TResult extends TheoryPracticeResult<TAnswer>,
> {
    item: TheoryPracticeResultSummaryItem<TQuestion, TAnswer, TResult>;
    index: number;
    totalAnswers: number;
}

export const TheoryPracticeResultReviewItem = <
    TQuestion extends TheoryPracticeResultQuestion<TAnswer>,
    TAnswer extends string,
    TResult extends TheoryPracticeResult<TAnswer>,
>({
    item,
    index,
    totalAnswers,
}: TheoryPracticeResultReviewItemProps<TQuestion, TAnswer, TResult>) => {
    const isCorrect = item.result.isCorrect;
    const Icon = isCorrect ? CheckCircle2 : XCircle;
    const selectedLabel = getTheoryQuestionAnswerLabel(
        item.question,
        item.result.selectedAnswer,
    );
    const correctLabel = getTheoryQuestionAnswerLabel(
        item.question,
        item.result.correctAnswer,
    );

    return (
        <div className="rounded-lg border p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                    <BgIcon
                        icon={Icon}
                        color={isCorrect ? 'green' : 'red'}
                        className="size-10 shrink-0"
                        iconClassName="size-5"
                    />
                    <div className="min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <Badge
                                variant={isCorrect ? 'success' : 'destructive'}
                            >
                                {isCorrect ? 'Poprawna' : 'Błędna'}
                            </Badge>
                            <Badge showIcon={false}>
                                Pytanie {index + 1}/{totalAnswers}
                            </Badge>
                        </div>
                        <p className="leading-snug font-bold">
                            {item.question.text}
                        </p>
                        <p className="text-muted-foreground text-sm">
                            Twoja odpowiedź: <strong>{selectedLabel}</strong>
                            {!isCorrect && (
                                <>
                                    {' '}
                                    · poprawna: <strong>{correctLabel}</strong>
                                </>
                            )}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};
