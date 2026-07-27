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
                'ml-8 flex items-center gap-3 rounded-md px-4 py-2 text-sm transition-colors duration-200',
                isActive
                    ? 'text-info-text bg-blue-600/10 font-bold'
                    : 'hover:bg-muted text-foreground font-normal',
            )}
            aria-current={isActive ? 'page' : undefined}
        >
            <span
                className={cn(
                    'size-2.5 shrink-0 rounded-[2px]',
                    isActive ? 'bg-primary-text' : 'invisible',
                )}
                aria-hidden="true"
            />
            <span className="truncate">{label}</span>
        </Link>
    </li>
);
