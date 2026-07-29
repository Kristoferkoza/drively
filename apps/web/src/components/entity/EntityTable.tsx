import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface EntityTableProps {
    children: ReactNode;
    className?: string;
}

/**
 * Shared overflow and border wrapper for entity tables.
 */
export const EntityTable = ({ children, className }: EntityTableProps) => (
    <div className={cn('bg-card overflow-hidden rounded-md border', className)}>
        <div className="overflow-x-auto">{children}</div>
    </div>
);
