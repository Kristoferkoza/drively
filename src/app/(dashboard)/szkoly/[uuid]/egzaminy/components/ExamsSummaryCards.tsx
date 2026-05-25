import { CalendarCheck, CheckCircle2, Clock, XCircle, type LucideIcon } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';
import type { CourseExamListResponse } from '@/lib/course-exams/schemas';

const SummaryCard = ({
    icon: Icon,
    label,
    value,
}: {
    icon: LucideIcon;
    label: string;
    value: number;
}) => (
    <Card>
        <CardContent className="flex items-center gap-3 p-4">
            <div className="rounded-xl bg-muted p-2">
                <Icon className="size-5" aria-hidden="true" />
            </div>
            <div>
                <div className="text-2xl font-bold">{value}</div>
                <div className="text-muted-foreground text-sm">{label}</div>
            </div>
        </CardContent>
    </Card>
);

export const ExamsSummaryCards = ({
    exams,
}: {
    exams: CourseExamListResponse;
}) => (
    <div className="grid gap-3 md:grid-cols-4">
        <SummaryCard icon={Clock} label="Zaplanowane" value={exams.scheduledCount} />
        <SummaryCard icon={CheckCircle2} label="Zdane" value={exams.passedCount} />
        <SummaryCard icon={XCircle} label="Niezdane" value={exams.failedCount} />
        <SummaryCard icon={CalendarCheck} label="Nadchodzące" value={exams.upcomingCount} />
    </div>
);
