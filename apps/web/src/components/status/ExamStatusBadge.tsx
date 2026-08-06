import { Badge } from '@/components/ui/badge';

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
    <Badge variant={getCourseExamStatusVariant(status)} showIcon={showIcon}>
        {getCourseExamStatusLabel(status)}
    </Badge>
);
