import type { ReactNode } from 'react';

import type { LucideIcon } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';

interface EntityListEmptyStateProps {
    icon: LucideIcon;
    title: string;
    description: string;
    action?: ReactNode;
    className?: string;
}

/**
 * Shared empty state for entity lists and tables.
 */
export const EntityListEmptyState = ({
    icon,
    title,
    description,
    action,
    className,
}: EntityListEmptyStateProps) => (
    <EmptyState
        icon={icon}
        title={title}
        description={description}
        variant="card"
        action={action}
        className={className}
    />
);
