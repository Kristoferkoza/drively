import Link from 'next/link';

import { cn } from '@/lib/cn';

export const SchoolSubItem = ({
    href,
    label,
    isActive,
}: {
    href: string;
    label: string;
    isActive: boolean;
}) => (
    <li>
        <Link
            href={href}
            className={cn(
                'ml-8 flex items-center rounded-md px-4 py-2 text-sm font-bold transition-all duration-200',
                isActive
                    ? 'bg-gray-100 text-blue-600'
                    : 'text-gray-600 hover:bg-gray-100/50 hover:text-gray-950',
            )}
            aria-current={isActive ? 'page' : undefined}
        >
            <span className="truncate">{label}</span>
        </Link>
    </li>
);
