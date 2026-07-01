import Link from 'next/link';

import { Clock, UserRound } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { createDetailsColumn } from '@/components/columns';
import { MetricTile, MetricTileGrid } from '@/components/metrics';
import { StaticTable, createColumn } from '@/components/static-table';
import { DateTime } from '@/components/time/DateTime';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { schoolRoutes } from '@/lib/routes';
import { formatDaysPl } from '@/utils/pluralizePl';

import type { SchoolWaitingInstructorStudent } from '../lib/schemas';
import { PaymentStatusBadge } from './PaymentStatusBadge';
import { WaitingInstructorQueuePagination } from './WaitingInstructorQueuePagination';

interface WaitingInstructorQueueProps {
    schoolUuid: string;
    students: SchoolWaitingInstructorStudent[];
    totalCount: number;
    title?: string;
    description?: string;
    backLinkHref?: string;
    backLinkLabel?: string;
}

const getFormalitiesBadgeVariant = (
    status: SchoolWaitingInstructorStudent['formalities']['status'],
): BadgeVariant => {
    if (status === 'READY') return 'success';
    if (status === 'NEEDS_CORRECTION') return 'destructive';
    return 'warning';
};

const getWaitEstimateBadgeVariant = (
    level: SchoolWaitingInstructorStudent['waitEstimate']['level'],
): BadgeVariant => {
    if (level === 'VERY_LONG') return 'destructive';
    if (level === 'LONG' || level === 'MEDIUM') return 'warning';
    if (level === 'SHORT') return 'success';
    return 'secondary';
};

const getWaitingInstructorColumns = (schoolUuid: string) => [
    createColumn<SchoolWaitingInstructorStudent>({
        header: 'Kursant',
        cell: (row) => (
            <div className="space-y-1">
                <div className="font-bold">{row.fullName}</div>
                <div className="text-muted-foreground text-xs">{row.email}</div>
                {row.phoneNumber && (
                    <div className="text-muted-foreground text-xs">
                        {row.phoneNumber}
                    </div>
                )}
            </div>
        ),
        width: 'full',
    }),
    createColumn<SchoolWaitingInstructorStudent>({
        header: 'Kurs',
        cell: (row) => (
            <div className="space-y-1">
                <Badge variant="primary" showIcon={false}>
                    Kat. {row.category}
                </Badge>
                <div className="text-muted-foreground text-xs">
                    {row.courseLabel || `Kurs kategorii ${row.category}`}
                </div>
            </div>
        ),
    }),
    createColumn<SchoolWaitingInstructorStudent>({
        header: 'Oczekiwanie',
        cell: (row) => (
            <div className="space-y-1">
                <div className="font-bold">{formatDaysPl(row.waitingDays)}</div>
                <div className="text-muted-foreground text-xs">
                    od <DateTime date={row.waitingSince} />
                </div>
                <Badge
                    variant={getWaitEstimateBadgeVariant(
                        row.waitEstimate.level,
                    )}
                    showIcon={false}
                >
                    {row.waitEstimate.label}
                </Badge>
                {row.waitEstimate.queuePosition && (
                    <div className="text-muted-foreground text-xs">
                        #{row.waitEstimate.queuePosition} w kolejce
                    </div>
                )}
            </div>
        ),
    }),
    createColumn<SchoolWaitingInstructorStudent>({
        header: 'Preferencja',
        cell: (row) => (
            <div className="space-y-1">
                {row.preferredInstructorUuid ? (
                    <Link
                        href={schoolRoutes.preferredInstructorQueue.format({
                            schoolUuid,
                            instructorUuid: row.preferredInstructorUuid,
                        })}
                        className="font-bold hover:underline"
                    >
                        {row.preferredInstructorName}
                    </Link>
                ) : (
                    <div>Dowolny instruktor</div>
                )}
                <div className="text-muted-foreground text-xs">
                    {row.waitingForLabel}
                </div>
            </div>
        ),
    }),
    createColumn<SchoolWaitingInstructorStudent>({
        header: 'Formalności',
        cell: (row) => (
            <div className="space-y-1">
                <Badge
                    variant={getFormalitiesBadgeVariant(row.formalities.status)}
                >
                    {row.formalities.label}
                </Badge>
                <div className="text-muted-foreground text-xs">
                    {row.formalities.acceptedCount}/
                    {row.formalities.requiredCount} kompletne
                </div>
            </div>
        ),
    }),
    createColumn<SchoolWaitingInstructorStudent>({
        header: 'Płatność',
        cell: (row) => <PaymentStatusBadge status={row.payment.status} />,
    }),
    createColumn<SchoolWaitingInstructorStudent>({
        header: 'Propozycja',
        cell: (row) =>
            row.activeProposal ? (
                <div className="space-y-1">
                    <Badge variant="pending">Wysłana</Badge>
                    <div className="text-muted-foreground text-xs">
                        {row.activeProposal.proposedInstructorName}
                    </div>
                    <div className="text-muted-foreground text-xs">
                        ważna do{' '}
                        <DateTime
                            date={row.activeProposal.expiresAt}
                            format="datetime"
                        />
                    </div>
                </div>
            ) : (
                <span className="text-muted-foreground">Brak</span>
            ),
    }),
    createColumn<SchoolWaitingInstructorStudent>({
        header: 'Sugestia',
        cell: (row) => (
            <p className="text-muted-foreground max-w-64 text-sm">
                {row.actionHint}
            </p>
        ),
    }),
    createDetailsColumn<SchoolWaitingInstructorStudent>(
        (row) =>
            schoolRoutes.studentTab.format({
                schoolUuid,
                courseUuid: row.uuid,
                tab: 'instruktor',
            }),
        'Obsłuż',
    ),
];

export const WaitingInstructorQueue = ({
    schoolUuid,
    students,
    totalCount,
    title = 'Kolejka do instruktora',
    description = 'Najstarsi oczekujący są na górze listy.',
    backLinkHref = schoolRoutes.students.format({ schoolUuid }),
    backLinkLabel = 'Wszyscy kursanci',
}: WaitingInstructorQueueProps) => {
    const withPreference = students.filter(
        (student) => student.preferredInstructorName,
    ).length;
    const withActiveProposal = students.filter(
        (student) => student.activeProposal,
    ).length;
    const withLongWaitEstimate = students.filter((student) =>
        ['LONG', 'VERY_LONG'].includes(student.waitEstimate.level),
    ).length;

    if (students.length === 0) {
        return (
            <Card>
                <CardContent className="py-8">
                    <EmptyState
                        icon={UserRound}
                        title="Brak kursantów w kolejce"
                        description="Wszyscy aktywni kursanci mają już przypisanego instruktora albo historyczne przypisanie tekstowe."
                        variant="inline"
                    />
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-4">
            <MetricTileGrid>
                <MetricTile
                    variant="summary"
                    label="Oczekujący"
                    value={totalCount}
                    helper="Aktywni bez przypisanego instruktora"
                />
                <MetricTile
                    variant="summary"
                    label="Z preferencją"
                    value={withPreference}
                    helper="Czekają na konkretnego instruktora"
                />
                <MetricTile
                    variant="summary"
                    label="Propozycje w toku"
                    value={withActiveProposal}
                    helper="Wysłane do decyzji kursanta"
                />
                <MetricTile
                    variant="summary"
                    label="Długie oczekiwanie"
                    value={withLongWaitEstimate}
                    helper="Warto rozważyć alternatywnego instruktora"
                />
            </MetricTileGrid>

            <Card>
                <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <CardTitle>{title}</CardTitle>
                        <p className="text-muted-foreground text-sm">
                            {description}
                        </p>
                    </div>
                    <Button variant="outline" size="sm" asChild>
                        <Link href={backLinkHref}>
                            <Clock className="size-4" aria-hidden="true" />
                            {backLinkLabel}
                        </Link>
                    </Button>
                </CardHeader>
                <CardContent>
                    <StaticTable
                        data={students}
                        columns={getWaitingInstructorColumns(schoolUuid)}
                        getRowKey={(row) => row.uuid}
                    />
                    <WaitingInstructorQueuePagination totalCount={totalCount} />
                </CardContent>
            </Card>
        </div>
    );
};
