'use client';

import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';

import {
    ChartContainer,
    ChartTooltip,
    ChartTooltipContent,
    type ChartConfig,
} from '@/components/ui/chart';

type PricingPoint = {
    month: string;
    revenue: number;
};

const chartConfig = {
    revenue: {
        label: 'Przychód',
        color: 'hsl(var(--chart-1))',
    },
} satisfies ChartConfig;

export const FinancesChart = ({ data }: { data: PricingPoint[] }) => {
    return (
        <ChartContainer config={chartConfig} className="h-80 w-full">
            <LineChart
                accessibilityLayer
                data={data}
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
                        `${Number(value).toLocaleString()} zł`
                    }
                />

                <ChartTooltip
                    cursor={false}
                    content={
                        <ChartTooltipContent
                            indicator="dot"
                            formatter={(value) => (
                                <span className="font-mono font-bold tabular-nums">
                                    {Number(value).toLocaleString()} zł
                                </span>
                            )}
                        />
                    }
                />

                <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="var(--color-revenue)"
                    strokeWidth={2}
                    dot={{
                        fill: 'var(--color-revenue)',
                    }}
                    activeDot={{
                        r: 6,
                    }}
                />
            </LineChart>
        </ChartContainer>
    );
}
