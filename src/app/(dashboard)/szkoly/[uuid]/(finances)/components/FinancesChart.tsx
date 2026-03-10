'use client';

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import {
    ChartContainer,
    ChartTooltip,
    ChartTooltipContent,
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
                    formatPriceWithCurrency(Number(value))
                }
            />

            <ChartTooltip
                cursor={false}
                content={
                    <ChartTooltipContent
                        indicator="dot"
                        formatter={(value) => (
                            <span className="font-bold tabular-nums">
                                {formatPriceWithCurrency(Number(value))}
                            </span>
                        )}
                    />
                }
            />

            <Bar
                dataKey="revenue"
                fill="var(--color-revenue)"
                radius={[8, 8, 0, 0]}
                barSize={22}
            />
        </BarChart>
    </ChartContainer>
);
