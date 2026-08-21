import { Badge } from '@/components/ui/badge';

import type { CourseExamStatus } from '@/lib/course-exams/schemas';
import {
    getCourseExamStatusLabel,
    getCourseExamStatusVariant,
} from '@/lib/status/exams';

interface ExamStatusBadgeProps {
    status: CourseExamStatus;
}

export const ExamStatusBadge = ({ status }: ExamStatusBadgeProps) => (
    <Badge variant={getCourseExamStatusVariant(status)}>
        {getCourseExamStatusLabel(status)}
    </Badge>
);
