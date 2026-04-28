import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/cn';

interface TimerCardProps {
    icon: LucideIcon;
    label: string;
    value: string;
    description: string;
    variant?: 'default' | 'active' | 'warning' | 'danger';
}

export const TimerCard = ({
    icon: Icon,
    label,
    value,
    description,
    variant = 'default',
}: TimerCardProps) => (
    <div
        className={cn(
            'space-y-2 rounded-lg border px-4 py-3',
            variant === 'default' && 'border-border bg-muted',
            variant === 'active' && 'text-primary border-blue-100 bg-blue-100',
            variant === 'warning' &&
                'border-yellow-300 bg-yellow-100 text-gray-900',
            variant === 'danger' && 'border-red-100 bg-red-100 text-red-600',
        )}
    >
        <div className="flex items-center gap-2">
            <Icon className="size-4 shrink-0" aria-hidden />
            <span className="text-xs font-bold uppercase">{label}</span>
        </div>

        <p className="text-2xl leading-none font-bold tabular-nums">{value}</p>

        <p className="text-xs opacity-80">{description}</p>
    </div>
);
