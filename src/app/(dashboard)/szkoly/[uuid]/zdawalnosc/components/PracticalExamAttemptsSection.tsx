import { ClipboardCheck } from 'lucide-react';

import { EntityListEmptyState, EntityTable } from '@/components/entity';
import { DateTime } from '@/components/time/DateTime';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

import type { CourseExam } from '@/lib/course-exams/schemas';

import { ExamStatusBadge } from '../../egzaminy/components/ExamStatusBadge';
import type { PracticalExamAttemptSummary } from '../lib/schemas';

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
                <EntityTable>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Kursant</TableHead>
                                <TableHead>Kategoria</TableHead>
                                <TableHead>Termin</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Uwagi</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {attempts.map((attempt) => (
                                <TableRow key={attempt.uuid}>
                                    <TableCell>
                                        <div className="font-bold">
                                            {attempt.studentName}
                                        </div>
                                        <div className="text-muted-foreground text-xs">
                                            {attempt.courseLabel || 'Kurs'}
                                        </div>
                                    </TableCell>
                                    <TableCell>Kat. {attempt.category}</TableCell>
                                    <TableCell>
                                        {attempt.scheduledAt ? (
                                            <DateTime
                                                date={attempt.scheduledAt}
                                                format="datetime"
                                            />
                                        ) : (
                                            'Bez terminu'
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <ExamStatusBadge
                                            status={attempt.status}
                                        />
                                    </TableCell>
                                    <TableCell className="text-muted-foreground max-w-64 text-sm">
                                        {attempt.resultNote || '—'}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </EntityTable>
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
