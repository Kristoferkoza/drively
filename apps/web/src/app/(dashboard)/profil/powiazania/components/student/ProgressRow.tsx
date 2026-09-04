'use client';

import type { LucideIcon } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Progress } from '@/components/ui/progress';

import { calculatePercent } from '@/lib/formatters/number';

interface ProgressRowProps {
    label: string;
    done: number;
    required: number;
    icon: LucideIcon;
    /**
     * Breakdown note shown under the bar (QA-WEB-086: the theory row uses this
     * to name the first aid hours already counted inside done/required,
     * without giving them a second, sibling bar).
     */
    caption?: string;
}

export const ProgressRow = ({
    label,
    done,
    required,
    icon,
    caption,
}: ProgressRowProps) => (
    <div className="space-y-1">
        <div className="text-muted-foreground flex items-center justify-between text-sm">
            <IconText
                icon={icon}
                iconClassName="size-3.5"
                className="gap-1 text-xs"
            >
                {label}
            </IconText>
            <span className="font-bold tabular-nums">
                {done}/{required} godz.
            </span>
        </div>

        <Progress
            value={calculatePercent(done, required)}
            aria-label={`${label}: ${done}/${required} godz.`}
        />

        {caption && (
            <p className="text-muted-foreground text-[11px] leading-tight">
                {caption}
            </p>
        )}
    </div>
);
