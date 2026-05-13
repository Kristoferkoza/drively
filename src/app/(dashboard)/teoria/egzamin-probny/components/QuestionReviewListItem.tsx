import type { QuestionReviewItem } from '../lib/result-review';
import { getReviewStatusMeta } from '../lib/result-review-status';

import { cn } from '@/lib/cn';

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
                'focus-ring flex min-w-36 items-center gap-3 rounded-lg border p-3 text-left text-sm transition-colors hover:border-primary lg:min-w-0 lg:mx-1',
                statusMeta.buttonClassName,
                isSelected && 'ring-primary/40 ring-2',
            )}
            aria-current={isSelected ? 'true' : undefined}
        >
            <StatusIcon className="size-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0">
                <span className="block font-bold">
                    Pytanie {item.questionNumber}
                </span>
                <span className="block truncate text-xs opacity-80">
                    {statusMeta.label} · {item.awardedPoints} /{' '}
                    {item.question.points} pkt
                </span>
            </span>
        </button>
    );
};
