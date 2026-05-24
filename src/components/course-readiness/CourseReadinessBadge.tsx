import { Badge, type BadgeVariant } from '@/components/ui/badge';

import type { CourseReadinessStatus } from '@/lib/course-readiness/schemas';

const getReadinessBadgeVariant = (status: CourseReadinessStatus): BadgeVariant => {
    switch (status) {
        case 'READY_FOR_PRACTICAL_EXAM':
            return 'success';
        case 'MISSING_DOCUMENTS':
            return 'warning';
        case 'MISSING_LESSONS':
            return 'pending';
        case 'IN_PROGRESS':
            return 'primary';
    }
};

interface CourseReadinessBadgeProps {
    status: CourseReadinessStatus;
    label: string;
}

export const CourseReadinessBadge = ({
    status,
    label,
}: CourseReadinessBadgeProps) => (
    <Badge variant={getReadinessBadgeVariant(status)} showIcon={false}>
        {label}
    </Badge>
);
