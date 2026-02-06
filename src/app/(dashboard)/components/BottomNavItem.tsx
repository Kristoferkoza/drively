import Link from 'next/link';

import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';

export const BottomNavItem = ({
    label,
    href,
    icon: Icon,
    isActive,
    badge,
}: {
    label: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
    isActive: boolean;
    badge?: number | null;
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
        <div className="relative">
            <Icon
                className={cn(
                    'size-5 shrink-0 transition-transform duration-200',
                    isActive && 'scale-110',
                )}
                aria-hidden="true"
            />
            {badge ? (
                <Badge
                    variant="primary"
                    showIcon={false}
                    className="absolute -top-2 -right-2 min-w-4 rounded-full px-1 text-center text-[10px]"
                >
                    {badge > 99 ? '99+' : badge}
                </Badge>
            ) : null}
        </div>

        <span className="text-center text-xs font-bold">{label}</span>
    </Link>
);
