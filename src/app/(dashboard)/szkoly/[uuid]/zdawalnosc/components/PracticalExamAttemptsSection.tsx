import { ClipboardCheck } from 'lucide-react';

import { EntityListEmptyState } from '@/components/entity';
import { StaticTable } from '@/components/static-table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { CourseExam } from '@/lib/course-exams/schemas';

import type { PracticalExamAttemptSummary } from '../lib/schemas';
import { practicalExamAttemptColumns } from './columns';

interface PracticalExamAttemptsSectionProps {
    attempts: CourseExam[];
    summary: PracticalExamAttemptSummary;
}

export const PracticalExamAttemptsSection = ({
    attempts,
    summary,
}: PracticalExamAttemptsSectionProps) => (
    <Card>
        <CardHeader>
            <CardTitle>Podejścia do egzaminu praktycznego WORD</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
            <p className="text-muted-foreground text-sm">
                Lista pokazuje ostatnie terminy egzaminu praktycznego WORD
                zapisane przy kursantach. Do zdawalności liczymy tylko statusy
                zdany i niezdany; terminy zaplanowane oraz odwołane są widoczne
                informacyjnie.
            </p>
            <p className="text-muted-foreground text-sm">
                Wynik egzaminu praktycznego WORD jest obecnie uzupełniany tylko
                w panelu administratora, bo aplikacja nie ma jeszcze panelu
                egzaminatora WORD.
            </p>

            {attempts.length > 0 ? (
                <StaticTable
                    data={attempts}
                    columns={practicalExamAttemptColumns}
                    getRowKey={(attempt) => attempt.uuid}
                />
            ) : (
                <EntityListEmptyState
                    icon={ClipboardCheck}
                    title="Brak podejść WORD"
                    description="Po dodaniu terminu egzaminu praktycznego WORD pojawi się tutaj."
                />
            )}

            <p className="text-muted-foreground text-xs">
                Łącznie zapisano {summary.totalAttempts} podejść, w tym{' '}
                {summary.scheduledAttempts} zaplanowanych i{' '}
                {summary.cancelledAttempts} odwołanych.
            </p>
        </CardContent>
    </Card>
);
