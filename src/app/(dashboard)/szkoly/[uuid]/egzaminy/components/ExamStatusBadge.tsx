import { StatusBadge } from '@/components/entity';

import type { CourseExamStatus } from '@/lib/course-exams/schemas';
import {
    getCourseExamStatusLabel,
    getCourseExamStatusVariant,
} from '@/lib/status/exams';

export const ExamStatusBadge = ({ status }: { status: CourseExamStatus }) => (
    <StatusBadge
        label={getCourseExamStatusLabel(status)}
        variant={getCourseExamStatusVariant(status)}
        showIcon={false}
    />
);
