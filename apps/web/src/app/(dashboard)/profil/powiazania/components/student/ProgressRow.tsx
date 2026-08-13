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
}

export const ProgressRow = ({
    label,
    done,
    required,
    icon,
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
                {done}/{required} h
            </span>
        </div>

        <Progress
            value={calculatePercent(done, required)}
            aria-label={`${label}: ${done}/${required} h`}
        />
    </div>
);
