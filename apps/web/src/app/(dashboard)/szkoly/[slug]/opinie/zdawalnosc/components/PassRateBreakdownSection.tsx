import { ChartColumn } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { formatPassRate } from '@/lib/formatters/number';

import {
    getPassRatePeriodNote,
    getPassRateScopeNote,
    type PassRateBreakdown,
} from '../lib/schemas';

type Row = {
    key: string;
    label: string;
    totalCount: number;
    passedCount: number;
    passRate: number | null;
};

const RowList = ({ rows, emptyText }: { rows: Row[]; emptyText: string }) => {
    if (rows.length === 0) {
        return (
            <EmptyState
                icon={ChartColumn}
                title="Brak danych"
                description={emptyText}
                variant="inline"
            />
        );
    }

    return (
        <ul className="space-y-3">
            {rows.map((row) => (
                <li key={row.key} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="min-w-0 truncate">{row.label}</span>
                        <span className="font-bold">
                            {row.totalCount === 0
                                ? 'brak podejść'
                                : formatPassRate(row.passRate)}
                        </span>
                    </div>
                    {row.passRate !== null && (
                        <div
                            className="bg-muted h-2 w-full overflow-hidden rounded-full"
                            role="img"
                            aria-label={`${row.label}: ${row.passRate}% zdanych, ${row.passedCount} z ${row.totalCount} podejść`}
                        >
                            <div
                                className="bg-primary h-full"
                                style={{ width: `${row.passRate}%` }}
                            />
                        </div>
                    )}
                    <p className="text-muted-foreground text-xs">
                        {row.totalCount === 0
                            ? 'Kursanci nie podchodzili jeszcze do egzaminu państwowego.'
                            : `${row.passedCount} z ${row.totalCount} podejść zakończonych wynikiem pozytywnym.`}
                    </p>
                </li>
            ))}
        </ul>
    );
};

/** A row under the minimum sample keeps its counts and has no bar: a bar reads as a verdict the data does not support. */
export const PassRateBreakdownSection = ({
    breakdown,
    windowDays,
}: {
    breakdown: PassRateBreakdown;
    windowDays: number;
}) => (
    <div className="space-y-2">
        <p className="text-muted-foreground text-sm">
            {getPassRateScopeNote(breakdown.scope)}{' '}
            {getPassRatePeriodNote(windowDays)}
        </p>
        <div className="grid gap-4 lg:grid-cols-2">
            <Card>
                <CardHeader>
                    <CardTitle>Zdawalność według instruktora</CardTitle>
                </CardHeader>
                <CardContent>
                    <RowList
                        rows={breakdown.instructors.map((row) => ({
                            key: row.uuid,
                            label: row.name,
                            totalCount: row.totalCount,
                            passedCount: row.passedCount,
                            passRate: row.passRate,
                        }))}
                        emptyText="Podział na instruktorów pojawi się, gdy kursanci z przypisanym instruktorem podejdą do egzaminu."
                    />
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Zdawalność według kategorii</CardTitle>
                </CardHeader>
                <CardContent>
                    <RowList
                        rows={breakdown.categories.map((row) => ({
                            key: row.category,
                            label: `Kategoria ${row.category}`,
                            totalCount: row.totalCount,
                            passedCount: row.passedCount,
                            passRate: row.passRate,
                        }))}
                        emptyText="Zdawalność w podziale na kategorie pojawi się po pierwszych egzaminach."
                    />
                </CardContent>
            </Card>
        </div>
    </div>
);
