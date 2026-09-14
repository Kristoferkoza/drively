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
import { formatDaysPl } from '@/utils/pluralize-pl';

import type { SchoolWaitingInstructorStudent } from '../lib/schemas';
import { PaymentStatusBadge } from './PaymentStatusBadge';
import { WaitingInstructorQueuePagination } from './WaitingInstructorQueuePagination';

interface WaitingInstructorQueueProps {
    schoolSlug: string;
    students: SchoolWaitingInstructorStudent[];
    totalCount: number;
    // Counted by the backend over the whole queue. Counting them from
    // `students` counted the page.
    withPreferenceCount: number;
    withActiveProposalCount: number;
    longWaitCount: number;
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

const getWaitingInstructorColumns = (schoolSlug: string) => [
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
                            schoolSlug,
                            instructorUuid: row.preferredInstructorUuid,
                        })}
                        // One line of a name, and the only way into that
                        // instructor's own queue, so on a phone the row takes
                        // the 44 px floor rather than leaving a thumb at 19.
                        className="inline-flex items-center font-bold hover:underline max-sm:min-h-11"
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
                schoolSlug,
                courseUuid: row.uuid,
                tab: 'instruktor',
            }),
        'Obsłuż',
    ),
];

export const WaitingInstructorQueue = ({
    schoolSlug,
    students,
    totalCount,
    withPreferenceCount,
    withActiveProposalCount,
    longWaitCount,
    title = 'Kolejka do instruktora',
    description = 'Najstarsi oczekujący są na górze listy.',
    backLinkHref = schoolRoutes.students.format({ schoolSlug }),
    backLinkLabel = 'Wszyscy kursanci',
}: WaitingInstructorQueueProps) => {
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
                    value={withPreferenceCount}
                    helper="Czekają na konkretnego instruktora"
                />
                <MetricTile
                    variant="summary"
                    label="Propozycje w toku"
                    value={withActiveProposalCount}
                    helper="Wysłane do decyzji kursanta"
                />
                {/* Counted only among learners waiting for a named instructor:
                    the estimate needs a queue position, and there is no queue
                    without one. Said plainly, because the tile read zero next
                    to a row that had been waiting 83 days for anybody. */}
                <MetricTile
                    variant="summary"
                    label="Długo u wybranego"
                    value={longWaitCount}
                    helper="Z preferencją, czekają najdłużej: warto zaproponować innego instruktora"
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
                    <Button variant="outline" size="sm" asChild icon={Clock}>
                        <Link href={backLinkHref}>{backLinkLabel}</Link>
                    </Button>
                </CardHeader>
                <CardContent>
                    <StaticTable
                        data={students}
                        columns={getWaitingInstructorColumns(schoolSlug)}
                        getRowKey={(row) => row.uuid}
                    />
                    <WaitingInstructorQueuePagination totalCount={totalCount} />
                </CardContent>
            </Card>
        </div>
    );
};
