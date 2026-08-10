import Link from 'next/link';

import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';
import { pluralizePl } from '@/utils/pluralizePl';

export const SidebarItem = ({
    icon: Icon,
    label,
    href,
    isActive,
    badge,
    collapsed = false,
}: {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    href: string;
    isActive: boolean;
    badge?: number | null;
    collapsed?: boolean;
}) => (
    <li>
        <Link
            href={href}
            // The rail is narrower than a tooltip component is worth: the
            // native title says the name on hover, and the label itself stays
            // in the accessibility tree rather than being replaced by one.
            title={collapsed ? label : undefined}
            className={cn(
                'flex items-center rounded-md transition-colors duration-200',
                collapsed ? 'justify-center px-0 py-3' : 'gap-3 px-4 py-3',
                isActive
                    ? 'text-info-text bg-blue-600/10 font-bold'
                    : 'hover:bg-muted text-foreground font-normal',
            )}
            aria-current={isActive ? 'page' : undefined}
        >
            <span className="relative shrink-0">
                <Icon
                    className={cn(
                        'size-5 shrink-0',
                        isActive ? 'text-info-text' : 'text-muted-foreground',
                    )}
                    aria-hidden="true"
                />
                {/* Collapsed, there is no room for the counter beside the
                    label, and dropping it would hide the one thing that asks
                    for attention. It rides the icon instead. */}
                {collapsed && badge ? (
                    <span className="bg-primary text-primary-foreground absolute -top-1.5 -right-2 rounded-full px-1 text-[10px] leading-4 font-bold tabular-nums">
                        {badge > 9 ? '9+' : badge}
                        <span className="sr-only">
                            {' '}
                            {pluralizePl(badge, {
                                one: 'nieprzeczytane',
                                few: 'nieprzeczytane',
                                many: 'nieprzeczytanych',
                            })}
                        </span>
                    </span>
                ) : null}
            </span>

            <span className={cn('flex-1 text-sm', collapsed && 'sr-only')}>
                {label}
            </span>

            {badge && !collapsed ? (
                <Badge variant="primary" className="rounded-md tabular-nums">
                    {badge > 99 ? '99+' : badge}
                </Badge>
            ) : null}
        </Link>
    </li>
);
