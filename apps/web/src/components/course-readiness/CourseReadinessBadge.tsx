import { Badge } from '@/components/ui/badge';

import type { CourseReadinessStatus } from '@/lib/course-readiness/schemas';
import { getReadinessStatusVariant } from '@/lib/status/readiness';

interface CourseReadinessBadgeProps {
    status: CourseReadinessStatus;
    label: string;
}

export const CourseReadinessBadge = ({
    status,
    label,
}: CourseReadinessBadgeProps) => (
    <Badge variant={getReadinessStatusVariant(status)} showIcon={false}>
        {label}
    </Badge>
);
