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
            'flex flex-col items-center gap-0.5 rounded-xl p-2 transition-all duration-200',
            isActive ? 'text-blue-600' : 'text-gray-600 hover:text-gray-950',
        )}
        aria-current={isActive ? 'page' : undefined}
    >
        <Icon
            className={cn(
                'size-5 shrink-0 transition-transform duration-200',
                isActive && 'scale-110',
            )}
            aria-hidden="true"
        />
        <span className="text-xs font-bold text-center">{label}</span>
    </Link>
);
