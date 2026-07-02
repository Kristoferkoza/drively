import Link from 'next/link';

import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';

export const BottomNavItem = ({
    label,
    shortLabel,
    href,
    icon: Icon,
    isActive,
    badge,
}: {
    label: string;
    shortLabel?: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
    isActive: boolean;
    badge?: number | null;
}) => (
    <Link
        href={href}
        className={cn(
            'flex min-w-0 flex-col items-center gap-0.5 rounded-xl p-2 transition-all duration-200',
            isActive
                ? 'text-info-text'
                : 'text-muted-foreground hover:text-foreground',
        )}
        aria-current={isActive ? 'page' : undefined}
        aria-label={label}
        title={label}
    >
        <div className="relative">
            <Icon
                className={cn(
                    'size-5 shrink-0 transition-transform duration-200',
                    isActive && 'scale-110',
                )}
                aria-hidden="true"
            />
            {badge && (
                <Badge
                    variant="primary"
                    showIcon={false}
                    className="text-xxs absolute -top-2 -right-2 min-w-4 rounded-full px-1 text-center text-white"
                >
                    {badge > 99 ? '99+' : badge}
                </Badge>
            )}
        </div>

        <span className="max-w-20 min-w-0 truncate text-center text-xs font-bold">
            {shortLabel ?? label}
        </span>
    </Link>
);
