'use client';

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import {
    ChartContainer,
    ChartTooltip,
    ChartTooltipContent,
    type ChartConfig,
} from '@/components/ui/chart';

import { formatMoney } from '@/lib/formatters/money';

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

// L26-DS-06: every chart here is single-series. Adding a second one means
// telling them apart by pattern or shape, not by colour alone (WCAG 1.4.1).
const MonthlyChart = ({
    title,
    description,
    data,
    config,
    emptyLabel,
}: {
    title: string;
    description: string;
    data: { month: string; count: number }[];
    config: ChartConfig;
    emptyLabel: string;
}) => (
    <div className="bg-card space-y-3 rounded-lg border p-4">
        <div className="space-y-1">
            <h2 className="font-heading text-sm font-bold">{title}</h2>
            <p className="text-muted-foreground text-xs">{description}</p>
        </div>
        {data.length === 0 ? (
            <p className="text-muted-foreground text-sm">{emptyLabel}</p>
        ) : (
            <>
                {/* `tabIndex={-1}` is the fix, and it is not optional. Recharts
                    puts `tabindex="0"` and `role="application"` on the svg by
                    default, the container hides the outline the browser would draw
                    on it, and `ChartContainer` marks the picture `aria-hidden`. A
                    focusable node inside an aria-hidden subtree is a stop a
                    keyboard reaches and a screen reader cannot name, which is
                    exactly what the review of 2026-08-08 found three times here.
                    The numbers are in the table below. */}
                <ChartContainer config={config} className="h-56 w-full">
                    <BarChart data={data} tabIndex={-1}>
                        <CartesianGrid vertical={false} />
                        <XAxis
                            dataKey="month"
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
                    <caption className="sr-only">{title}</caption>
                    <thead>
                        <tr>
                            <th scope="col" className="text-left">
                                Miesiąc
                            </th>
                            <th scope="col" className="text-left">
                                Liczba
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.map((point) => (
                            <tr key={point.month}>
                                <td>{point.month}</td>
                                <td>{point.count}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </>
        )}
    </div>
);

export const SchoolAnalyticsCharts = ({
    analytics,
}: {
    analytics: SchoolAnalytics;
}) => (
    <div className="space-y-4">
        <div className="bg-card grid gap-3 rounded-lg border p-4 tabular-nums sm:grid-cols-3">
            <div>
                <p className="text-muted-foreground text-xs">
                    Aktywni kursanci
                </p>
                <p className="text-lg font-bold">
                    {analytics.activeStudentCount}
                </p>
            </div>
            {analytics.showMoney && analytics.money && (
                <>
                    <div>
                        <p className="text-muted-foreground text-xs">
                            Wpłacone raty
                        </p>
                        <p className="text-lg font-bold">
                            {formatMoney(analytics.money.paidAmount)}
                        </p>
                    </div>
                    <div>
                        <p className="text-muted-foreground text-xs">
                            Pozostało do zapłaty
                        </p>
                        <p className="text-lg font-bold">
                            {formatMoney(analytics.money.outstandingAmount)}
                        </p>
                    </div>
                </>
            )}
        </div>

        <MonthlyChart
            title="Nowe zapisy w miesiącach"
            description="Ilu kursantów rozpoczęło kurs, ostatnie 12 miesięcy."
            data={analytics.enrollmentsByMonth}
            config={enrollmentConfig}
            emptyLabel="Brak zapisów w tym okresie."
        />

        <MonthlyChart
            title="Zrealizowane jazdy w miesiącach"
            description="Ile jazd faktycznie się odbyło, obłożenie instruktorów i aut."
            data={analytics.lessonsByMonth}
            config={lessonConfig}
            emptyLabel="Brak zrealizowanych jazd w tym okresie."
        />

        <div className="bg-card space-y-3 rounded-lg border p-4">
            <div className="space-y-1">
                <h2 className="font-heading text-sm font-bold">
                    Gdzie stoją kursanci
                </h2>
                <p className="text-muted-foreground text-xs">
                    Aktywne kursy według postępu praktyki. Zamknięty kurs nie
                    stoi w miejscu, więc go tu nie ma.
                </p>
            </div>
            {/* Same opt-out as the charts above, and this one never had
                `accessibilityLayer`: the focusable svg is the Recharts default. */}
            <ChartContainer config={progressConfig} className="h-56 w-full">
                <BarChart data={analytics.progressBands} tabIndex={-1}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} />
                    <YAxis
                        allowDecimals={false}
                        tickLine={false}
                        axisLine={false}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="count" fill="var(--color-count)" radius={4} />
                </BarChart>
            </ChartContainer>
            <table className="w-full text-sm tabular-nums">
                <caption className="sr-only">
                    Aktywne kursy według postępu praktyki
                </caption>
                <thead>
                    <tr>
                        <th scope="col" className="text-left">
                            Postęp
                        </th>
                        <th scope="col" className="text-left">
                            Kursanci
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {analytics.progressBands.map((band) => (
                        <tr key={band.label}>
                            <td>{band.label}</td>
                            <td>{band.count}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    </div>
);
