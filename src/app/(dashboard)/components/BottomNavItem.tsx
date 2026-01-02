import Link from 'next/link';

import { cn } from '@/lib/cn';

export const BottomNavItem = ({
    label,
    href,
    icon: Icon,
    isActive,
}: {
    label: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
    isActive: boolean;
}) => (
    <Link
        key={label}
        href={href}
        className={cn(
            'flex flex-col items-center gap-0.5 rounded-xl px-3 py-2 transition-all duration-200',
            isActive
                ? 'bg-nav-active-bg text-nav-active'
                : 'text-nav-foreground hover:text-foreground hover:bg-accent',
        )}
        aria-current={isActive ? 'page' : undefined}
    >
        <Icon
            className={cn(
                'size-6 transition-transform duration-200',
                isActive && 'scale-110',
            )}
        />
        <span className="text-xs font-medium">{label}</span>
    </Link>
);
