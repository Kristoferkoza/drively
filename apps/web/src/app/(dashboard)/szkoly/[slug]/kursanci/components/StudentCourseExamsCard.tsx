import { CalendarCheck } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { IconText } from '@/components/IconText';
import { ExamStatusBadge } from '@/components/status';
import { DateTime } from '@/components/time/DateTime';

import {
    getCourseExamKindLabel,
    getCourseExamTypeLabel,
} from '@/lib/status/exams';

import type { SchoolStudentDetail } from '../lib/schemas';

interface StudentCourseExamsCardProps {
    exams: SchoolStudentDetail['exams'];
}

export const StudentCourseExamsCard = ({
    exams,
}: StudentCourseExamsCardProps) => (
    <div className="bg-card space-y-3 rounded-sm border p-4">
        <IconText icon={CalendarCheck} className="text-sm font-bold">
            Egzaminy
        </IconText>
        {exams.length > 0 ? (
            <div className="space-y-2">
                {exams.map((exam) => (
                    <div
                        key={exam.uuid}
                        className="bg-muted flex flex-col gap-2 rounded-lg p-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                        <div className="space-y-1 text-sm">
                            <div className="font-bold">
                                {getCourseExamKindLabel(exam.examKind)} ·{' '}
                                {getCourseExamTypeLabel(exam.examType)}
                            </div>
                            <div className="text-muted-foreground text-xs">
                                {exam.scheduledAt ? (
                                    <DateTime
                                        date={exam.scheduledAt}
                                        format="datetime"
                                    />
                                ) : (
                                    'Bez terminu'
                                )}
                                {exam.theoryPoints !== null
                                    ? ` · ${exam.theoryPoints}/74 pkt`
                                    : ''}
                            </div>
                            {exam.resultNote && (
                                <div className="text-muted-foreground text-xs">
                                    {exam.resultNote}
                                </div>
                            )}
                        </div>
                        <ExamStatusBadge status={exam.status} />
                    </div>
                ))}
            </div>
        ) : (
            <EmptyState
                icon={CalendarCheck}
                title="Brak egzaminów"
                description="Do tego kursu nie przypisano jeszcze egzaminów."
                variant="inline"
            />
        )}
    </div>
);
