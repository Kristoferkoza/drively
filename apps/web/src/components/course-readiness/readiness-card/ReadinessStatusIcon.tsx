import { CheckCircle2, CircleDashed, HelpCircle, XCircle } from 'lucide-react';

import type { CourseReadinessItemStatus } from '@/lib/course-readiness/schemas';

export const ReadinessStatusIcon = ({
    status,
}: {
    status: CourseReadinessItemStatus;
}) => {
    switch (status) {
        case 'COMPLETED':
            return (
                <CheckCircle2
                    className="text-success-text size-4 shrink-0"
                    aria-hidden="true"
                />
            );
        case 'NOT_REQUIRED':
            return (
                <CircleDashed
                    className="text-muted-foreground size-4 shrink-0"
                    aria-hidden="true"
                />
            );
        // "no data yet" is not the same claim as "not required",
        // so it gets its own glyph (matching the badge's `pending` tone) instead
        // of sharing NOT_REQUIRED's dashed circle.
        case 'NO_DATA':
            return (
                <HelpCircle
                    className="text-info-text size-4 shrink-0"
                    aria-hidden="true"
                />
            );
        case 'MISSING':
            return (
                <XCircle
                    className="text-warning-text size-4 shrink-0"
                    aria-hidden="true"
                />
            );
        default: {
            const _exhaustive: never = status;
            return _exhaustive;
        }
    }
};
