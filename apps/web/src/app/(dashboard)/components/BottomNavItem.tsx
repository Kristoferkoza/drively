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
            'focus-ring flex min-w-0 flex-col items-center gap-1 rounded-md p-2 transition-colors',
            isActive
                ? 'text-info-text'
                : 'text-muted-foreground hover:text-foreground',
        )}
        aria-current={isActive ? 'page' : undefined}
        aria-label={label}
        title={label}
    >
        <div className="relative">
            <Icon className="size-5 shrink-0" aria-hidden="true" />
            {badge && (
                <Badge
                    variant="primary"
                    showIcon={false}
                    className="absolute -top-2 -right-2 min-w-4 px-1 text-center tabular-nums"
                >
                    {badge > 99 ? '99+' : badge}
                </Badge>
            )}
        </div>

        <span
            className={cn(
                'max-w-20 min-w-0 truncate text-center text-xs',
                isActive ? 'font-bold' : 'font-normal',
            )}
        >
            {shortLabel ?? label}
        </span>

        {/* The active tab is marked by the same square the sidebar uses, so
            the shell speaks one language at every width. */}
        <span
            className={cn(
                'size-1.5 rounded-[2px]',
                isActive ? 'bg-primary-text' : 'invisible',
            )}
            aria-hidden="true"
        />
    </Link>
);
