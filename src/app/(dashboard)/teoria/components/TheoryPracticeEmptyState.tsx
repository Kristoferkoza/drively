import type { ReactNode } from 'react';

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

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
    <Card>
        <CardHeader>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
        </CardHeader>
        {actions && (
            <CardContent className="flex flex-wrap gap-3">
                {actions}
            </CardContent>
        )}
    </Card>
);
