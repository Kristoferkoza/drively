import Link from 'next/link';

import { cn } from '@/lib/cn';

export const SidebarItem = ({
    icon: Icon,
    label,
    href,
    isActive,
}: {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    href: string;
    isActive: boolean;
}) => (
    <li key={label}>
        <Link
            href={href}
            className={cn(
                'flex items-center gap-3 rounded-xl px-4 py-3 font-medium transition-all duration-200',
                isActive
                    ? 'bg-sidebar-accent text-sidebar-primary'
                    : 'text-muted-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-foreground',
            )}
            aria-current={isActive ? 'page' : undefined}
        >
            <Icon
                className={cn(
                    'size-6 transition-transform duration-200',
                    isActive && 'scale-110',
                )}
            />
            <span className={isActive ? 'font-bold' : ''}>{label}</span>

            {isActive && (
                <div className="bg-sidebar-primary ml-auto size-2 rounded-full" />
            )}
        </Link>
    </li>
);
