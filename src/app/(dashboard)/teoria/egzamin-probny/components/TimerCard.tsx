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
            variant === 'active' && 'border-primary bg-primary/10 text-primary',
            variant === 'warning' &&
                'border-yellow-300 bg-yellow-100 text-gray-900',
            variant === 'danger' && 'border-red-600 bg-red-100 text-red-600',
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
