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
    <li>
        <Link
            href={href}
            className={cn(
                'flex items-center gap-3 rounded-md px-4 py-3 font-bold transition-all duration-200',
                isActive
                    ? 'bg-gray-100 text-blue-600'
                    : 'text-gray-600 hover:bg-gray-100/50 hover:text-gray-950',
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
            <span>{label}</span>

            {isActive && (
                <div className="ml-auto size-2 rounded-full bg-blue-600" />
            )}
        </Link>
    </li>
);
