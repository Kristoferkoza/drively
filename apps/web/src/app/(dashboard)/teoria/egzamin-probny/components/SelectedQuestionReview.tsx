import { BgIcon } from '@/components/BgIcon';
import { Heading } from '@/components/Heading';
import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';

import { getReadableAnswer } from '../lib/answer-labels';
import type { QuestionReviewItem } from '../lib/result-review';
import { getReviewStatusMeta } from '../lib/result-review-status';
import { getAnswerGridClassName } from '../lib/utils';
import { ExamQuestionMedia } from './ExamQuestionMedia';
import { ExamReviewAnswerOption } from './ExamReviewAnswerOption';

interface SelectedQuestionReviewProps {
    item: QuestionReviewItem;
}

export const SelectedQuestionReview = ({
    item,
}: SelectedQuestionReviewProps) => {
    const statusMeta = getReviewStatusMeta(item.status);

    return (
        <div className="bg-muted/20 space-y-4 rounded-md border p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                    <BgIcon
                        icon={statusMeta.icon}
                        color={statusMeta.iconColor}
                    />

                    <div className="min-w-0 space-y-2">
                        <Badge variant={statusMeta.badgeVariant}>
                            {statusMeta.label}
                        </Badge>

                        <div className="space-y-1">
                            <Heading
                                level={3}
                                size="md"
                                className="leading-tight"
                            >
                                Pytanie {item.questionNumber}
                            </Heading>
                            <p className="text-muted-foreground text-sm">
                                Zdobyte punkty:{' '}
                                <strong className="text-foreground tabular-nums">
                                    {item.awardedPoints} /{' '}
                                    {item.question.points}
                                </strong>
                            </p>
                        </div>
                    </div>
                </div>

                <div className="bg-background rounded-lg border px-3 py-2 text-sm sm:text-right">
                    <p className="text-muted-foreground">Twoja odpowiedź</p>
                    <p className="font-bold">
                        {getReadableAnswer(item.selectedAnswer)}
                    </p>
                </div>
            </div>

            {item.question.media && (
                <ExamQuestionMedia media={item.question.media} />
            )}

            <div className="space-y-3">
                <p className="leading-relaxed font-bold">
                    {item.question.text}
                </p>

                <ul
                    className={cn(
                        'grid gap-3',
                        getAnswerGridClassName(item.question.options.length),
                    )}
                    aria-label="Odpowiedzi do pytania"
                >
                    {item.question.options.map((option) => (
                        <ExamReviewAnswerOption
                            key={option.key}
                            option={option}
                            selectedAnswer={item.selectedAnswer}
                            correctAnswer={item.question.correctAnswer}
                        />
                    ))}
                </ul>
            </div>
        </div>
    );
};
