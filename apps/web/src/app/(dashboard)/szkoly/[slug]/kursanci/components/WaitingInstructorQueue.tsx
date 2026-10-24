import Link from 'next/link';

import { Clock, UserRound } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { MetricTile, MetricTileGrid } from '@/components/metrics';
import { StaticTable, createColumn } from '@/components/static-table';
import { DateTime } from '@/components/time/DateTime';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { schoolRoutes } from '@/lib/routes';
import { getWaitEstimateVariant } from '@/lib/status/instructor-assignment';
import { formatDaysPl } from '@/utils/pluralize-pl';
import { safeGet } from '@/utils/safe-get';

import type { SchoolWaitingInstructorStudent } from '../lib/schemas';
import { getWaitingQueueTiles } from '../lib/waiting-queue-tiles';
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
    /** Set on one instructor's queue, whose counters then name that instructor. */
    instructorName?: string;
    title?: string;
    description?: string;
    backLinkHref?: string;
    backLinkLabel?: string;
}

type FormalitiesStatus =
    SchoolWaitingInstructorStudent['formalities']['status'];

const FORMALITIES_VARIANT: Record<FormalitiesStatus, BadgeVariant> = {
    READY: 'success',
    MISSING_DOCUMENTS: 'warning',
    NEEDS_CORRECTION: 'destructive',
};

const getFormalitiesBadgeVariant = (status: FormalitiesStatus): BadgeVariant =>
    safeGet(FORMALITIES_VARIANT, status) ?? 'default';

const getWaitingInstructorColumns = (schoolSlug: string) => [
    createColumn<SchoolWaitingInstructorStudent>({
        header: 'Kursant',
        role: 'title',
        cell: (row) => (
            <div className="space-y-1">
                {/* A table column is never narrower than its longest word, so a
                    surname with no space in it is capped and breaks inside. */}
                <div className="font-bold wrap-break-word md:max-w-48">
                    {row.fullName}
                </div>
                {/* A long address would set the column's floor and push the table
                    past the screen; it may break anywhere instead. */}
                <div className="text-muted-foreground text-xs break-all">
                    {row.email}
                </div>
                {row.phoneNumber && (
                    <div className="text-muted-foreground text-xs">
                        {row.phoneNumber}
                    </div>
                )}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Badge variant="primary" showIcon={false}>
                        Kat. {row.category}
                    </Badge>
                    <span className="text-muted-foreground text-xs">
                        {row.courseLabel || `Kurs kategorii ${row.category}`}
                    </span>
                </div>
            </div>
        ),
    }),
    createColumn<SchoolWaitingInstructorStudent>({
        header: 'Co dalej',
        cell: (row) => (
            <div className="space-y-1">
                {row.activeProposal && (
                    <div className="space-y-1">
                        <Badge variant="pending">Propozycja wysłana</Badge>
                        <div className="text-muted-foreground text-xs">
                            {row.activeProposal.proposedInstructorName}, ważna
                            do{' '}
                            <DateTime
                                date={row.activeProposal.expiresAt}
                                format="datetime"
                            />
                        </div>
                    </div>
                )}
                <p className="text-sm">{row.actionHint}</p>
                {/* The step and the way to take it stand together: a column of
                    its own pushed the table past 1440 px. */}
                <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="mt-1 h-auto max-w-full py-2 whitespace-normal md:whitespace-nowrap"
                >
                    <Link
                        href={schoolRoutes.studentTab.format({
                            schoolSlug,
                            courseUuid: row.uuid,
                            tab: 'instruktor',
                        })}
                    >
                        Przypisz instruktora
                    </Link>
                </Button>
            </div>
        ),
        width: 'full',
    }),
    createColumn<SchoolWaitingInstructorStudent>({
        header: 'Oczekiwanie',
        cell: (row) => (
            <div className="space-y-1">
                <div className="font-bold">{formatDaysPl(row.waitingDays)}</div>
                <div className="text-muted-foreground text-xs">
                    od <DateTime date={row.waitingSince} />
                </div>
                <Badge variant={getWaitEstimateVariant(row.waitEstimate.level)}>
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
        header: 'Formalności i płatność',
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
                <PaymentStatusBadge status={row.payment.status} />
            </div>
        ),
    }),
];

export const WaitingInstructorQueue = ({
    schoolSlug,
    students,
    totalCount,
    withPreferenceCount,
    withActiveProposalCount,
    longWaitCount,
    instructorName,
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
                        description="Wszyscy aktywni kursanci mają już instruktora."
                        variant="inline"
                    />
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-4">
            <MetricTileGrid>
                {getWaitingQueueTiles(
                    {
                        totalCount,
                        withPreferenceCount,
                        withActiveProposalCount,
                        longWaitCount,
                    },
                    instructorName,
                ).map((tile) => (
                    <MetricTile
                        key={tile.label}
                        variant="summary"
                        label={tile.label}
                        value={tile.value}
                        helper={tile.helper}
                    />
                ))}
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
