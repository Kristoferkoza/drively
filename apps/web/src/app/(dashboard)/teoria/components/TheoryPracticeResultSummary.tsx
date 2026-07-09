import { Trophy } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { TheoryPracticeResultActions } from './practice-result-summary/TheoryPracticeResultActions';
import { TheoryPracticeResultMetrics } from './practice-result-summary/TheoryPracticeResultMetrics';
import { TheoryPracticeResultReviewList } from './practice-result-summary/TheoryPracticeResultReviewList';
import { getTheoryPracticeSummary } from './practice-result-summary/summaryHelpers';
import type {
    TheoryPracticeResult,
    TheoryPracticeResultQuestion,
    TheoryPracticeResultSummaryItem,
    TheoryPracticeResultSummaryProps,
} from './practice-result-summary/types';

export type { TheoryPracticeResultSummaryItem };

export const TheoryPracticeResultSummary = <
    TQuestion extends TheoryPracticeResultQuestion<TAnswer>,
    TAnswer extends string,
    TResult extends TheoryPracticeResult<TAnswer>,
>({
    title,
    description,
    modeLabel,
    items,
    backHref,
    backLabel = 'Wróć do teorii',
    restartLabel = 'Uruchom ponownie',
    onRestart,
}: TheoryPracticeResultSummaryProps<TQuestion, TAnswer, TResult>) => {
    const { correctAnswers, totalAnswers, score } =
        getTheoryPracticeSummary(items);

    return (
        <Card className="rounded-lg shadow-sm">
            <CardHeader className="gap-3">
                <div className="flex items-start gap-3">
                    <BgIcon
                        icon={Trophy}
                        color={score >= 80 ? 'green' : 'yellow'}
                    />
                    <div className="space-y-1">
                        <CardTitle>{title}</CardTitle>
                        <CardDescription>{description}</CardDescription>
                    </div>
                </div>
            </CardHeader>

            <CardContent className="space-y-5">
                <TheoryPracticeResultMetrics
                    correctAnswers={correctAnswers}
                    totalAnswers={totalAnswers}
                    score={score}
                    modeLabel={modeLabel}
                />

                <TheoryPracticeResultReviewList items={items} />

                <TheoryPracticeResultActions
                    backHref={backHref}
                    backLabel={backLabel}
                    restartLabel={restartLabel}
                    onRestart={onRestart}
                />
            </CardContent>
        </Card>
    );
};
