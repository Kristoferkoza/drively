import { CalendarCheck } from 'lucide-react';

import {
    DetailSectionCard,
    DetailSectionTitle,
} from '@/components/DetailSectionCard';
import { EmptyState } from '@/components/EmptyState';
import { RecordRow } from '@/components/RecordRow';
import { ExamStatusBadge } from '@/components/status';
import { DateTime } from '@/components/time/DateTime';

import {
    getCourseExamKindLabel,
    getCourseExamTypeLabel,
} from '@/lib/status/exams';
import { theoryExamFacts } from '@/lib/theory-exam-facts';

import type { SchoolStudentDetail } from '../lib/schemas';

interface StudentCourseExamsCardProps {
    exams: SchoolStudentDetail['exams'];
}

export const StudentCourseExamsCard = ({
    exams,
}: StudentCourseExamsCardProps) => (
    <DetailSectionCard
        header={<DetailSectionTitle>Egzaminy</DetailSectionTitle>}
    >
        {exams.length > 0 ? (
            <div className="space-y-2">
                {exams.map((exam) => (
                    <RecordRow key={exam.uuid}>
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
                                    ? ` · ${exam.theoryPoints}/${theoryExamFacts.maxScore} pkt`
                                    : ''}
                            </div>
                            {exam.resultNote && (
                                <div className="text-muted-foreground text-xs">
                                    {exam.resultNote}
                                </div>
                            )}
                        </div>
                        <ExamStatusBadge status={exam.status} />
                    </RecordRow>
                ))}
            </div>
        ) : (
            <EmptyState
                icon={CalendarCheck}
                title="Brak egzaminów"
                description="Egzaminy kursu zapisuje się na liście Kursanci > Egzaminy i stamtąd trafiają tutaj."
                variant="inline"
            />
        )}
    </DetailSectionCard>
);
