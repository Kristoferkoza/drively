import { SegmentedProgress } from '@/components/SegmentedProgress';
import { Progress } from '@/components/ui/progress';

import { calculatePercent, formatNumber } from '@/lib/formatters/number';

import type { CourseProgressSection } from '../lib/schemas';
import { formatProgressValue } from '../lib/utils';

interface ProgressSummaryProps {
    label: string;
    value: CourseProgressSection;
    /** `bar` belongs in a dense list: thirty squares in a 140 px cell turn into a blob. */
    variant?: 'segments' | 'bar';
    /** The theory row names the first aid hours already counted inside `value`. */
    note?: string;
}

export const ProgressSummary = ({
    label,
    value,
    variant = 'segments',
    note,
}: ProgressSummaryProps) => {
    const percentage = calculatePercent(value.done, value.required);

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
                    caption={`${formatNumber(value.done)} z ${formatNumber(value.required)} godzin · ${label.toLowerCase()}`}
                />
            ) : (
                <Progress
                    value={percentage}
                    aria-label={`${label}: ${formatNumber(value.done)} z ${formatNumber(value.required)} godzin`}
                />
            )}
            {note && (
                <p className="text-muted-foreground text-[11px] leading-tight">
                    {note}
                </p>
            )}
        </div>
    );
};
