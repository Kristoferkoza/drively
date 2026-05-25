import { Badge } from '@/components/ui/badge';
import {
    getCourseExamStatusLabel,
    getCourseExamStatusVariant,
} from '@/lib/course-exams/constants';
import type { CourseExamStatus } from '@/lib/course-exams/schemas';

export const ExamStatusBadge = ({ status }: { status: CourseExamStatus }) => (
    <Badge variant={getCourseExamStatusVariant(status)} showIcon={false}>
        {getCourseExamStatusLabel(status)}
    </Badge>
);
