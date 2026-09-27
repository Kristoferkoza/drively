import Link from 'next/link';

import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';
import { pluralizePl } from '@/utils/pluralize-pl';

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
            'focus-visible:focus-ring flex min-w-0 flex-col items-center gap-1 rounded-md p-2 transition-colors',
            isActive
                ? 'text-info-text'
                : 'text-muted-foreground hover:text-foreground',
        )}
        aria-current={isActive ? 'page' : undefined}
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
                    {badge}
                    <span className="sr-only">
                        {' '}
                        {pluralizePl(badge, {
                            one: 'nieprzeczytane',
                            few: 'nieprzeczytane',
                            many: 'nieprzeczytanych',
                        })}
                    </span>
                </Badge>
            )}
        </div>

        {/* No width cap: an 80 px one cut "Powiadomienia" on a 390 px phone,
            while five labels at their natural width fit the bar. */}
        <span
            className={cn(
                'min-w-0 truncate text-center text-xs',
                isActive ? 'font-bold' : 'font-normal',
            )}
        >
            {shortLabel ?? label}
        </span>
    </Link>
);
