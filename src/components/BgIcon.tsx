import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/cn';
import { safeGet } from '@/utils/safeGet';

interface BgIconProps {
    color?: 'white' | 'blue' | 'purple';
    icon: LucideIcon;
    className?: string;
    iconClassName?: string;
}

const COLOR_CLASSES: Record<
    NonNullable<BgIconProps['color']>,
    { bg: string; fg: string }
> = {
    white: { bg: 'bg-white/10', fg: 'text-white' },
    blue: { bg: 'bg-blue-700/10', fg: 'text-blue-700' },
    purple: { bg: 'bg-purple-700/10', fg: 'text-purple-700' },
};

export const BgIcon = ({
    color = 'blue',
    icon: Icon,
    className,
    iconClassName,
}: BgIconProps) => {
    const c = safeGet(COLOR_CLASSES, color);
    if (!c) return null;

    return (
        <div className={cn('rounded-xl p-2 shrink-0', c.bg, className)}>
            <Icon
                className={cn('size-5', c.fg, iconClassName)}
                aria-hidden="true"
            />
        </div>
    );
};
