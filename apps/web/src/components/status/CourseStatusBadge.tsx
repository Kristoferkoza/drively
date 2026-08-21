import { Badge } from '@/components/ui/badge';

import type { CourseStatus } from '@/lib/status/courses';
import {
    getCourseStatusLabel,
    getCourseStatusVariant,
} from '@/lib/status/courses';

interface CourseStatusBadgeProps {
    status: CourseStatus;
}

export const CourseStatusBadge = ({ status }: CourseStatusBadgeProps) => (
    <Badge variant={getCourseStatusVariant(status)}>
        {getCourseStatusLabel(status)}
    </Badge>
);
