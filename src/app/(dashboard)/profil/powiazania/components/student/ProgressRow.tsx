'use client';

import type { LucideIcon } from 'lucide-react';

import { Progress } from '@/components/ui/progress';

import { cn } from '@/lib/cn';

import { progressPercent } from '../../lib/utils';

interface ProgressRowProps {
    label: string;
    done: number;
    required: number;
    icon: LucideIcon;
    className?: string;
}

export const ProgressRow = ({
    label,
    done,
    required,
    icon: Icon,
    className,
}: ProgressRowProps) => {
    const pct = progressPercent(done, required);

    return (
        <div className={cn('space-y-1', className)}>
            <div className="text-muted-foreground flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5">
                    <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                    {label}
                </span>
                <span className="text-foreground font-bold">
                    {done}/{required}h
                </span>
            </div>

            <Progress value={pct} className="h-1.5" />
        </div>
    );
};
