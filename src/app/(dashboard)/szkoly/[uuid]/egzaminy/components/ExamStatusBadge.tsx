import { StatusBadge } from '@/components/entity';
import {
    getCourseExamStatusLabel,
    getCourseExamStatusVariant,
} from '@/lib/course-exams/constants';
import type { CourseExamStatus } from '@/lib/course-exams/schemas';

export const ExamStatusBadge = ({ status }: { status: CourseExamStatus }) => (
    <StatusBadge
        label={getCourseExamStatusLabel(status)}
        variant={getCourseExamStatusVariant(status)}
        showIcon={false}
    />
);
