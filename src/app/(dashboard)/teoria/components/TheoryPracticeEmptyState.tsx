import type { ReactNode } from 'react';

import { EmptyState } from '@/components/EmptyState';

interface TheoryPracticeEmptyStateProps {
    title: string;
    description: ReactNode;
    actions?: ReactNode;
}

export const TheoryPracticeEmptyState = ({
    title,
    description,
    actions,
}: TheoryPracticeEmptyStateProps) => (
    <EmptyState
        title={title}
        description={description}
        variant="card"
        action={actions}
    />
);
