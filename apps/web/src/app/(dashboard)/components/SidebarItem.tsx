import Link from 'next/link';

import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';

export const SidebarItem = ({
    icon: Icon,
    label,
    href,
    isActive,
    badge,
}: {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    href: string;
    isActive: boolean;
    badge?: number | null;
}) => (
    <li>
        <Link
            href={href}
            className={cn(
                'flex items-center gap-3 rounded-md px-4 py-3 transition-colors duration-200',
                isActive
                    ? 'text-info-text bg-blue-600/10 font-bold'
                    : 'hover:bg-muted text-foreground font-normal',
            )}
            aria-current={isActive ? 'page' : undefined}
        >
            {/* The square marker carries the active signal, so the icon no
                longer scales. It stays in the flow while hidden, which keeps
                every label on the same left edge. */}
            <span
                className={cn(
                    'size-2.5 shrink-0 rounded-[2px]',
                    isActive ? 'bg-primary-text' : 'invisible',
                )}
                aria-hidden="true"
            />

            <Icon
                className={cn(
                    'size-5 shrink-0',
                    isActive ? 'text-info-text' : 'text-muted-foreground',
                )}
                aria-hidden="true"
            />

            <span className="flex-1 text-sm">{label}</span>

            {badge && (
                <Badge variant="primary" className="rounded-md tabular-nums">
                    {badge > 99 ? '99+' : badge}
                </Badge>
            )}
        </Link>
    </li>
);
