'use client';

import { useTransition } from 'react';

import { ClipboardCheck } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Pagination } from '@/components/pagination';
import { StaticTable } from '@/components/static-table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { CourseExam } from '@/lib/course-exams/schemas';

import type { PracticalExamAttemptSummary } from '../lib/schemas';
import { getPracticalExamAttemptColumns } from './columns';

interface PracticalExamAttemptsSectionProps {
    attempts: CourseExam[];
    /** Set when the reader may open student cards. */
    studentCardSchoolSlug?: string;
    summary: PracticalExamAttemptSummary;
    totalCount: number;
    windowDays: number;
}

export const PracticalExamAttemptsSection = ({
    attempts,
    studentCardSchoolSlug,
    summary,
    totalCount,
    windowDays,
}: PracticalExamAttemptsSectionProps) => {
    const [pending, startTransition] = useTransition();

    return (
        <Card aria-busy={pending}>
            <CardHeader>
                <CardTitle>Podejścia do egzaminu praktycznego WORD</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <p className="text-muted-foreground text-sm">
                    Lista pokazuje terminy egzaminu praktycznego WORD z
                    ostatnich {windowDays} dni i nadchodzące, zapisane przy
                    kursantach. Do zdawalności liczymy tylko statusy zdany i
                    niezdany; terminy zaplanowane oraz odwołane są widoczne
                    informacyjnie.
                </p>
                <p className="text-muted-foreground text-sm">
                    Wynik egzaminu praktycznego WORD jest obecnie uzupełniany
                    tylko w panelu administratora, bo aplikacja nie ma jeszcze
                    panelu egzaminatora WORD.
                </p>

                {attempts.length > 0 ? (
                    <>
                        <StaticTable
                            data={attempts}
                            columns={getPracticalExamAttemptColumns(
                                studentCardSchoolSlug,
                            )}
                            getRowKey={(attempt) => attempt.uuid}
                        />
                        <Pagination
                            totalItems={totalCount}
                            pending={pending}
                            startTransition={startTransition}
                        />
                    </>
                ) : (
                    <EmptyState
                        variant="card"
                        icon={ClipboardCheck}
                        title="Brak podejść WORD"
                        description="Po dodaniu terminu egzaminu praktycznego WORD pojawi się tutaj."
                    />
                )}

                <p className="text-muted-foreground text-xs">
                    W tym okresie zapisano {summary.totalAttempts} podejść, w
                    tym {summary.scheduledAttempts} zaplanowanych i{' '}
                    {summary.cancelledAttempts} odwołanych.
                </p>
            </CardContent>
        </Card>
    );
};
