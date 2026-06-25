import { CheckCircle2, CircleDashed, XCircle } from 'lucide-react';

import type { CourseReadinessItemStatus } from '@/lib/course-readiness/schemas';

export const ReadinessStatusIcon = ({
    status,
}: {
    status: CourseReadinessItemStatus;
}) => {
    if (status === 'COMPLETED') {
        return (
            <CheckCircle2
                className="text-success-text size-4 shrink-0"
                aria-hidden="true"
            />
        );
    }

    if (status === 'NOT_REQUIRED') {
        return (
            <CircleDashed
                className="text-muted-foreground size-4 shrink-0"
                aria-hidden="true"
            />
        );
    }

    return (
        <XCircle
            className="text-warning-text size-4 shrink-0"
            aria-hidden="true"
        />
    );
};
