'use client';

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { MetricTile, MetricTileGrid } from '@/components/metrics';
import {
    ChartContainer,
    ChartTooltip,
    ChartTooltipContent,
    type ChartConfig,
} from '@/components/ui/chart';

import { formatMonthYear } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';

import { AnalyticsSection } from './AnalyticsSection';
import type { SchoolAnalytics } from './analytics-schemas';

const enrollmentConfig = {
    count: { label: 'Zapisy', color: 'var(--chart-1)' },
} satisfies ChartConfig;

const lessonConfig = {
    count: { label: 'Jazdy', color: 'var(--chart-2)' },
} satisfies ChartConfig;

const progressConfig = {
    count: { label: 'Kursanci', color: 'var(--chart-3)' },
} satisfies ChartConfig;

// The API sends a month as "2026-05"; the axis, the tooltip and the table name it.
const withMonthLabel = (points: SchoolAnalytics['lessonsByMonth']) =>
    points.map((point) => ({ ...point, label: formatMonthYear(point.month) }));

// Every chart here is single-series. Adding a second one means
// telling them apart by pattern or shape, not by colour alone (WCAG 1.4.1).
const CategoryChart = <TPoint extends { count: number }>({
    title,
    description,
    caption,
    data,
    categoryKey,
    getCategory,
    categoryHeader,
    valueHeader,
    config,
    emptyLabel,
}: {
    title: string;
    description: string;
    /** Screen-reader name of the table, when it differs from the title. */
    caption?: string;
    data: TPoint[];
    /** Recharts axis key. */
    categoryKey: string;
    /** The same value read for the table, without indexing by a variable. */
    getCategory: (point: TPoint) => string;
    categoryHeader: string;
    valueHeader: string;
    config: ChartConfig;
    emptyLabel: string;
}) => (
    <AnalyticsSection title={title} description={description}>
        {data.length === 0 ? (
            <p className="text-muted-foreground text-sm">{emptyLabel}</p>
        ) : (
            <>
                {/* `tabIndex={-1}` is required: Recharts makes the svg focusable and `ChartContainer`
                    marks it aria-hidden, a stop a keyboard reaches and a screen reader cannot name.
                    The numbers are in the table below. */}
                <ChartContainer config={config} className="h-56 w-full">
                    <BarChart data={data} tabIndex={-1}>
                        <CartesianGrid vertical={false} />
                        <XAxis
                            dataKey={categoryKey}
                            tickLine={false}
                            axisLine={false}
                        />
                        <YAxis
                            allowDecimals={false}
                            tickLine={false}
                            axisLine={false}
                        />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Bar
                            dataKey="count"
                            fill="var(--color-count)"
                            radius={4}
                        />
                    </BarChart>
                </ChartContainer>
                {/* A table beside the chart: the numbers have to be readable
                    without reading a shape (DESIGN.md, WCAG 1.1.1). */}
                <table className="w-full text-sm tabular-nums">
                    <caption className="sr-only">{caption ?? title}</caption>
                    <thead>
                        <tr>
                            <th scope="col" className="text-left">
                                {categoryHeader}
                            </th>
                            <th scope="col" className="text-left">
                                {valueHeader}
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.map((point) => (
                            <tr key={getCategory(point)}>
                                <td>{getCategory(point)}</td>
                                <td>{point.count}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </>
        )}
    </AnalyticsSection>
);

export const SchoolAnalyticsCharts = ({
    analytics,
    scopeNote,
}: {
    analytics: SchoolAnalytics;
    scopeNote: string;
}) => (
    <div className="space-y-4">
        <MetricTileGrid className="sm:grid-cols-3 xl:grid-cols-3">
            <MetricTile
                variant="summary"
                label="Aktywni kursanci"
                value={analytics.activeStudentCount}
                helper={scopeNote}
            />
            {analytics.showMoney && analytics.money && (
                <>
                    <MetricTile
                        variant="summary"
                        label="Wpłacone raty łącznie"
                        value={formatMoney(analytics.money.paidAmount)}
                        helper="Od początku, nie z jednego miesiąca"
                    />
                    <MetricTile
                        variant="summary"
                        label="Pozostało do zapłaty łącznie"
                        value={formatMoney(analytics.money.outstandingAmount)}
                        helper="Ze wszystkich rat uzgodnionych z biurem"
                    />
                </>
            )}
        </MetricTileGrid>

        <CategoryChart
            title="Nowe zapisy w miesiącach"
            description="Ilu kursantów rozpoczęło kurs, ostatnie 12 miesięcy."
            data={withMonthLabel(analytics.enrollmentsByMonth)}
            categoryKey="label"
            getCategory={(point) => point.label}
            categoryHeader="Miesiąc"
            valueHeader="Liczba"
            config={enrollmentConfig}
            emptyLabel="Brak zapisów w tym okresie."
        />

        <CategoryChart
            title="Zrealizowane jazdy w miesiącach"
            description="Ile jazd faktycznie się odbyło, obłożenie instruktorów i aut."
            data={withMonthLabel(analytics.lessonsByMonth)}
            categoryKey="label"
            getCategory={(point) => point.label}
            categoryHeader="Miesiąc"
            valueHeader="Liczba"
            config={lessonConfig}
            emptyLabel="Brak zrealizowanych jazd w tym okresie."
        />

        <CategoryChart
            title="Gdzie stoją kursanci"
            description="Aktywne kursy według postępu praktyki. Zamknięty kurs nie stoi w miejscu, więc go tu nie ma."
            caption="Aktywne kursy według postępu praktyki"
            data={analytics.progressBands}
            categoryKey="label"
            getCategory={(band) => band.label}
            categoryHeader="Postęp"
            valueHeader="Kursanci"
            config={progressConfig}
            emptyLabel="Brak aktywnych kursów."
        />
    </div>
);
