import { StatusBadge } from '@/components/entity';

import type { CourseExamStatus } from '@/lib/course-exams/schemas';
import {
    getCourseExamStatusLabel,
    getCourseExamStatusVariant,
} from '@/lib/status/exams';

interface ExamStatusBadgeProps {
    status: CourseExamStatus;
    showIcon?: boolean;
}

export const ExamStatusBadge = ({
    status,
    showIcon = false,
}: ExamStatusBadgeProps) => (
    <StatusBadge
        label={getCourseExamStatusLabel(status)}
        variant={getCourseExamStatusVariant(status)}
        showIcon={showIcon}
    />
);
