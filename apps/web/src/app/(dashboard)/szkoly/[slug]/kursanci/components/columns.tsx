import { createDateColumn, createDetailsColumn } from '@/components/columns';
import { createColumn } from '@/components/static-table';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';

import { formatMoney } from '@/lib/formatters/money';
import { schoolRoutes } from '@/lib/routes';

import type { SchoolStudent } from '../lib/schemas';
import { PaymentStatusBadge } from './PaymentStatusBadge';
import { ProgressSummary } from './ProgressSummary';
import { StudentStatusBadge } from './StudentStatusBadge';

export const createCourseColumn = <
    TRow extends { category: string; courseLabel: string },
>() =>
    createColumn<TRow>({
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
    });

export const getStudentColumns = (schoolSlug: string) => [
    createColumn<SchoolStudent>({
        header: 'Kursant',
        cell: (row) => (
            // A phone number and an address are single tokens: broken across two
            // lines they stop being copyable at a glance, so `whitespace-nowrap`
            // makes the column claim the width it needs.
            <div className="space-y-1">
                <div className="font-bold">{row.fullName}</div>
                <div className="text-muted-foreground text-xs whitespace-nowrap">
                    {row.email}
                </div>
                {row.phoneNumber && (
                    <div className="text-muted-foreground text-xs whitespace-nowrap">
                        {row.phoneNumber}
                    </div>
                )}
            </div>
        ),
        width: 'full',
    }),
    createCourseColumn<SchoolStudent>(),
    createColumn<SchoolStudent>({
        header: 'Status',
        cell: (row) => <StudentStatusBadge status={row.status} />,
        role: 'meta',
    }),
    createColumn<SchoolStudent>({
        header: 'Instruktor',
        cell: (row) => (
            <div className="space-y-1">
                <div className="whitespace-nowrap">{row.instructor.name}</div>
                {row.instructor.phone && (
                    <div className="text-muted-foreground text-xs whitespace-nowrap">
                        {row.instructor.phone}
                    </div>
                )}
            </div>
        ),
    }),
    createColumn<SchoolStudent>({
        header: 'Płatność',
        cell: (row) => (
            <div className="space-y-1">
                <PaymentStatusBadge status={row.payment.status} />
                {row.payment.amount === null &&
                row.totalPrice === null ? null : (
                    <div className="text-muted-foreground text-xs">
                        {formatMoney(row.payment.amount ?? row.totalPrice ?? 0)}
                    </div>
                )}
            </div>
        ),
    }),
    createColumn<SchoolStudent>({
        header: 'Praktyka',
        cell: (row) => (
            <div className="min-w-36">
                <ProgressSummary
                    label="Jazdy"
                    value={row.progress.practice}
                    variant="bar"
                />
            </div>
        ),
    }),
    createColumn<SchoolStudent>({
        header: 'Najbliższa lekcja',
        cell: (row) =>
            row.nextLessonAt ? (
                <DateTime date={row.nextLessonAt} format="datetime" />
            ) : (
                <span className="text-muted-foreground">Brak</span>
            ),
        role: 'hidden',
    }),
    {
        ...createDateColumn<SchoolStudent>('startedAt', 'Start', 'date'),
        role: 'hidden' as const,
    },
    createDetailsColumn<SchoolStudent>(
        (row) =>
            schoolRoutes.student.format({
                schoolSlug,
                courseUuid: row.uuid,
            }),
        'Szczegóły',
    ),
];
