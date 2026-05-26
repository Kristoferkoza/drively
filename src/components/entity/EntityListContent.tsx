import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface EntityListContentProps {
    children: ReactNode;
    pending?: boolean;
    className?: string;
}

/**
 * Applies a consistent pending state to list/table content while search params reload.
 */
export const EntityListContent = ({
    children,
    pending = false,
    className,
}: EntityListContentProps) => (
    <div className={cn(pending && 'opacity-60', className)}>{children}</div>
);
