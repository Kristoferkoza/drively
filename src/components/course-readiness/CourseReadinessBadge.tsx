import { Badge } from '@/components/ui/badge';
import { getReadinessStatusVariant } from '@/lib/status/readiness';

import type { CourseReadinessStatus } from '@/lib/course-readiness/schemas';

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
