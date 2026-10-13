import { CheckCircle2, ClipboardCheck, Clock, XCircle } from 'lucide-react';

import { EntitySummaryCards } from '@/components/entity';

import type { CourseExamListResponse } from '@/lib/course-exams/schemas';

// "Do potwierdzenia" (past exams with no result) replaced "Nadchodzące", a subset of
// "Zaplanowane" that read the same number beside it and said nothing new.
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
            // Scheduled with the date behind it; a helper line would push the list
            // below the first phone screen.
            {
                icon: ClipboardCheck,
                label: 'Do potwierdzenia',
                value: exams.toSettleCount,
            },
        ]}
    />
);
