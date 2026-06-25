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
                    ? 'bg-blue-600/10 text-blue-600'
                    : 'hover:bg-muted text-muted-foreground hover:text-foreground',
            )}
            aria-current={isActive ? 'page' : undefined}
        >
            <span className="truncate">{label}</span>
        </Link>
    </li>
);
