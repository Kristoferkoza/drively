import type { LucideIcon } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Progress } from '@/components/ui/progress';

import { calculatePercent } from '@/lib/formatters/number';

import type { ProgressPart } from '../lib/schemas';

interface CourseProgressRowProps {
    icon: LucideIcon;
    label: string;
    progress: ProgressPart;
    /**
     * Breakdown note shown under the bar (QA-WEB-086: the theory row uses this
     * to name the first aid hours already counted inside `progress`, without
     * giving them a second, sibling bar).
     */
    caption?: string;
}

export const CourseProgressRow = ({
    icon,
    label,
    progress,
    caption,
}: CourseProgressRowProps) => (
    <div className="space-y-1.5">
        <div className="text-muted-foreground flex items-center justify-between gap-3 text-xs">
            <IconText icon={icon} iconClassName="size-3.5" className="gap-1">
                {label}
            </IconText>

            <span className="text-foreground font-bold">
                {progress.done}/{progress.required} godz.
            </span>
        </div>

        <Progress
            value={calculatePercent(progress.done, progress.required)}
            aria-label={`${label}: ${progress.done}/${progress.required} godz.`}
        />

        {caption && (
            <p className="text-muted-foreground text-[11px] leading-tight">
                {caption}
            </p>
        )}
    </div>
);
