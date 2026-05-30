import { Progress } from '@/components/ui/progress';

import type { CourseProgressSection } from '../lib/schemas';
import { formatProgressValue, getProgressPercentage } from '../lib/utils';

interface ProgressSummaryProps {
    label: string;
    value: CourseProgressSection;
}

export const ProgressSummary = ({ label, value }: ProgressSummaryProps) => {
    const percentage = getProgressPercentage(value);

    return (
        <div className="space-y-1">
            <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-muted-foreground">{label}</span>
                <span className="font-bold">{formatProgressValue(value)}</span>
            </div>
            <Progress
                value={percentage}
                aria-label={`${label}: ${percentage}%`}
            />
        </div>
    );
};
