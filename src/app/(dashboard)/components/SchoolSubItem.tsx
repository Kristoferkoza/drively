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
                    ? 'bg-blue-600/15 text-white'
                    : 'text-gray-400 hover:bg-white/5 hover:text-gray-200',
            )}
            aria-current={isActive ? 'page' : undefined}
        >
            <span className="truncate">{label}</span>
        </Link>
    </li>
);
