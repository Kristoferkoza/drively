import { SegmentedProgress } from '@/components/SegmentedProgress';
import { Progress } from '@/components/ui/progress';

import type { CourseProgressSection } from '../lib/schemas';
import { formatProgressValue, getProgressPercentage } from '../lib/utils';

interface ProgressSummaryProps {
    label: string;
    value: CourseProgressSection;
    /**
     * `segments` counts hours one by one and belongs on a card, where the
     * course is the subject. `bar` belongs in a dense list, where thirty
     * squares in a 140 px cell turn into a blob instead of a number.
     */
    variant?: 'segments' | 'bar';
}

export const ProgressSummary = ({
    label,
    value,
    variant = 'segments',
}: ProgressSummaryProps) => {
    const percentage = getProgressPercentage(value);

    return (
        <div className="space-y-1">
            <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-muted-foreground">{label}</span>
                <span className="font-bold tabular-nums">
                    {formatProgressValue(value)}
                </span>
            </div>
            {variant === 'segments' ? (
                <SegmentedProgress
                    done={value.done}
                    total={value.required}
                    caption={`${value.done} z ${value.required} godzin · ${label.toLowerCase()}`}
                />
            ) : (
                <Progress
                    value={percentage}
                    aria-label={`${label}: ${value.done} z ${value.required} godzin`}
                />
            )}
        </div>
    );
};
