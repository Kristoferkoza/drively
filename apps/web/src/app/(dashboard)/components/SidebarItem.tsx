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
                'flex items-center gap-3 rounded-md px-4 py-3 font-bold transition-all duration-200',
                isActive
                    ? 'text-info-text bg-blue-600/10'
                    : 'hover:bg-muted text-muted-foreground hover:text-foreground',
            )}
            aria-current={isActive ? 'page' : undefined}
        >
            <Icon
                className={cn(
                    'size-5 shrink-0 transition-transform duration-200',
                    isActive ? 'text-info-text scale-110' : 'text-current',
                )}
                aria-hidden="true"
            />

            <span className="flex-1 text-sm">{label}</span>

            {badge && (
                <Badge variant="primary" className="rounded-full">
                    {badge > 99 ? '99+' : badge}
                </Badge>
            )}
        </Link>
    </li>
);
