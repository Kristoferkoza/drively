'use client';

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import {
    ChartContainer,
    ChartTooltip,
    type ChartConfig,
} from '@/components/ui/chart';

import { formatPriceWithCurrency } from '@/utils/price';

import type { MonthlyIncome } from '../lib/schemas';

const chartConfig = {
    revenue: {
        label: 'Przychód',
        color: 'var(--chart-2)',
    },
} satisfies ChartConfig;

export const FinancesChart = ({ income }: { income: MonthlyIncome[] }) => (
    <ChartContainer config={chartConfig} className="mt-2 h-60 w-full">
        <BarChart
            accessibilityLayer
            data={income}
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
                tickFormatter={(value) =>
                    `${(Number(value) / 1000).toFixed(0)} tys. zł`
                }
            />

            <ChartTooltip
                cursor={false}
                content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;

                    const data = payload[0]?.payload as
                        | MonthlyIncome
                        | undefined;
                    if (!data) return null;

                    return (
                        <div className="bg-background rounded-lg border px-3 py-2 shadow-sm">
                            <p className="text-muted-foreground text-sm">
                                {data.fullMonth}
                            </p>
                            <p className="font-bold tabular-nums">
                                {formatPriceWithCurrency(data.revenue)}
                            </p>
                        </div>
                    );
                }}
            />

            <Bar
                dataKey="revenue"
                fill="var(--color-revenue)"
                radius={[8, 8, 0, 0]}
                barSize={22}
                activeBar={{ opacity: 0.8 }}
            />
        </BarChart>
    </ChartContainer>
);
