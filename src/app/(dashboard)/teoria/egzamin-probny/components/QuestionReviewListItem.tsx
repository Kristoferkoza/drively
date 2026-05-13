import { cn } from '@/lib/cn';

import type { QuestionReviewItem } from '../lib/result-review';
import { getReviewStatusMeta } from '../lib/result-review-status';

interface QuestionReviewListItemProps {
    item: QuestionReviewItem;
    isSelected: boolean;
    onSelect: () => void;
}

export const QuestionReviewListItem = ({
    item,
    isSelected,
    onSelect,
}: QuestionReviewListItemProps) => {
    const statusMeta = getReviewStatusMeta(item.status);
    const StatusIcon = statusMeta.icon;

    return (
        <button
            type="button"
            onClick={onSelect}
            className={cn(
                'focus-ring hover:border-primary flex min-w-36 items-center gap-3 rounded-lg border p-3 text-left text-sm transition-colors lg:mx-1 lg:min-w-0',
                statusMeta.buttonClassName,
                isSelected && 'ring-primary/40 ring-2',
            )}
            aria-current={isSelected ? 'step' : undefined}
        >
            <StatusIcon className="size-4 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
                <p className="font-bold">
                    Pytanie {item.questionNumber}
                </p>
                <span className="truncate text-muted-foreground text-xs">
                    {statusMeta.label} · {item.awardedPoints} /{' '}
                    {item.question.points} pkt
                </span>
            </div>
        </button>
    );
};
