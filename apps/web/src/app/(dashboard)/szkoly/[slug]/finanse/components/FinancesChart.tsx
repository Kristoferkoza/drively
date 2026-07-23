'use client';

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import {
    ChartContainer,
    ChartTooltip,
    type ChartConfig,
} from '@/components/ui/chart';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

import { formatChartMoneyTick, formatMoney } from '@/lib/formatters/money';

import type { MonthlyIncome } from '../lib/monthly-income-schema';

const chartConfig = {
    revenue: {
        label: 'Przychód',
        color: 'var(--chart-2)',
    },
} satisfies ChartConfig;

// L26-DS-06: wykres jest jednoseryjny — przy dokładaniu drugiej serii
// rozróżnij je wzorem wypełnienia lub kształtem, nie samym kolorem
// (WCAG 1.4.1; DESIGN.md §8).
export const FinancesChart = ({ income }: { income: MonthlyIncome[] }) => {
    // Backend buduje pełny rok od stycznia; miesiące po bieżącym to
    // strukturalne zera, nie zmierzone dane — zero ≠ brak danych (DS-06),
    // więc przyszłość nie wchodzi na wykres ani do tabeli.
    const measured = income.slice(0, new Date().getMonth() + 1);
    const total = measured.reduce((sum, month) => sum + month.revenue, 0);
    const best = measured.reduce(
        (top, month) => (month.revenue > top.revenue ? month : top),
        measured[0],
    );

    return (
        <div className="space-y-3">
            <ChartContainer config={chartConfig} className="mt-2 h-60 w-full">
                <BarChart
                    accessibilityLayer
                    data={measured}
                    margin={{ top: 8, right: 12, left: 12, bottom: 8 }}
                >
                    <CartesianGrid vertical={false} />

                    <XAxis
                        dataKey="month"
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                    />

                    <YAxis
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                        tickFormatter={formatChartMoneyTick}
                    />

                    <ChartTooltip
                        cursor={false}
                        content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;

                            const data = payload[0]?.payload as
                                MonthlyIncome | undefined;
                            if (!data) return null;

                            return (
                                <div className="bg-background rounded-sm border px-3 py-2">
                                    <p className="text-muted-foreground text-sm">
                                        {data.fullMonth}
                                    </p>
                                    <p className="font-bold tabular-nums">
                                        {formatMoney(data.revenue)}
                                    </p>
                                </div>
                            );
                        }}
                    />

                    <Bar
                        dataKey="revenue"
                        fill="var(--color-revenue)"
                        radius={[4, 4, 0, 0]}
                        barSize={22}
                        activeBar={{ opacity: 0.8 }}
                    />
                </BarChart>
            </ChartContainer>

            {/* Tekstowy odpowiednik wykresu (DESIGN.md §8). */}
            <p className="text-muted-foreground text-sm">
                Zmierzone miesiące: {measured.length}. Łącznie:{' '}
                <span className="text-foreground font-bold tabular-nums">
                    {formatMoney(total)}
                </span>
                {best && best.revenue > 0 && (
                    <>
                        {' '}
                        • najlepszy miesiąc: {best.fullMonth} (
                        <span className="tabular-nums">
                            {formatMoney(best.revenue)}
                        </span>
                        )
                    </>
                )}
            </p>

            <details className="group">
                <summary className="text-primary-text focus-ring w-fit cursor-pointer rounded-sm text-sm font-bold">
                    Dane wykresu (tabela)
                </summary>
                <div className="mt-3">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Miesiąc</TableHead>
                                <TableHead className="text-right">
                                    Przychód
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {measured.map((month) => (
                                <TableRow key={month.month}>
                                    <TableCell>{month.fullMonth}</TableCell>
                                    <TableCell className="text-right">
                                        {formatMoney(month.revenue)}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </details>
        </div>
    );
};
