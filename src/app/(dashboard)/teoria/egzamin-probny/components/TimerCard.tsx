import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/cn';
import { IconText } from '@/components/IconText';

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
            'rounded-md border px-4 py-3',
            variant === 'default' && 'border-border bg-muted',
            variant === 'active' &&
                'text-primary border-blue-600/70 bg-blue-100',
            variant === 'warning' &&
                'border-yellow-300 bg-yellow-100 text-gray-900',
            variant === 'danger' && 'border-red-100 bg-red-100 text-red-600',
        )}
    >
        <IconText
            icon={icon}
            iconClassName="size-4 text-current"
            className="gap-2"
        >
            <span className="text-xs font-bold uppercase">{label}</span>
        </IconText>

        <p className="text-2xl font-bold">{value}</p>
        <p className="text-xs">{description}</p>
    </div>
);
