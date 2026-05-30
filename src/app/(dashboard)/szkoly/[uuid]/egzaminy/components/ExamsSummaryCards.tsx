import { CalendarCheck, CheckCircle2, Clock, XCircle } from 'lucide-react';

import { EntitySummaryCards } from '@/components/entity';

import type { CourseExamListResponse } from '@/lib/course-exams/schemas';

export const ExamsSummaryCards = ({
    exams,
}: {
    exams: CourseExamListResponse;
}) => (
    <EntitySummaryCards
        items={[
            { icon: Clock, label: 'Zaplanowane', value: exams.scheduledCount },
            { icon: CheckCircle2, label: 'Zdane', value: exams.passedCount },
            { icon: XCircle, label: 'Niezdane', value: exams.failedCount },
            {
                icon: CalendarCheck,
                label: 'Nadchodzące',
                value: exams.upcomingCount,
            },
        ]}
    />
);
