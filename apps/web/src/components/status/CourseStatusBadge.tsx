import { StatusBadge } from '@/components/entity';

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
    <StatusBadge
        label={getCourseStatusLabel(status)}
        variant={getCourseStatusVariant(status)}
        showIcon={showIcon}
    />
);
