import { Badge } from '@/components/ui/badge';

import type { CourseStatus } from '@/lib/status/courses';
import {
    getCourseStatusLabel,
    getCourseStatusVariant,
} from '@/lib/status/courses';

interface CourseStatusBadgeProps {
    status: CourseStatus;
    showIcon?: boolean;
}

export const CourseStatusBadge = ({
    status,
    showIcon = false,
}: CourseStatusBadgeProps) => (
    <Badge variant={getCourseStatusVariant(status)} showIcon={showIcon}>
        {getCourseStatusLabel(status)}
    </Badge>
);
