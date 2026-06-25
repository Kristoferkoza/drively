import type { LucideIcon } from 'lucide-react';

import { IconText } from '@/components/IconText';

import { cn } from '@/lib/cn';

interface TimerCardProps {
    icon: LucideIcon;
    label: string;
    value: string;
    description: string;
    variant?: 'default' | 'active' | 'warning' | 'danger';
}

export const TimerCard = ({
    icon,
    label,
    value,
    description,
    variant = 'default',
}: TimerCardProps) => (
    <div
        className={cn(
            'rounded-lg border px-4 py-3 shadow-sm transition-colors',
            variant === 'default' && 'border-border bg-accent/50',
            variant === 'active' &&
                'text-info-text border-blue-600/40 bg-blue-600/10',
            variant === 'warning' &&
                'text-warning-text border-yellow-500/40 bg-yellow-500/12',
            variant === 'danger' &&
                'text-danger-text border-red-600/40 bg-red-600/10',
        )}
    >
        <IconText
            icon={icon}
            iconClassName="size-4 text-current"
            className="items-center gap-2"
        >
            <span className="text-xs font-bold tracking-wide uppercase">
                {label}
            </span>
        </IconText>

        <p className="text-2xl font-bold tabular-nums">{value}</p>
        <p className="text-xs">{description}</p>
    </div>
);
