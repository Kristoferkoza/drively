'use client';

import * as React from 'react';

import * as RechartsPrimitive from 'recharts';
import { type TooltipPayloadEntry } from 'recharts';

import { cn } from '@/lib/cn';
import { safeGet } from '@/utils/safeGet';

export type ChartConfig = {
    [k in string]: {
        label?: React.ReactNode;
        icon?: React.ComponentType;
        color?: string;
    };
};

type ChartContextProps = {
    config: ChartConfig;
};

const ChartContext = React.createContext<ChartContextProps | null>(null);

function useChart() {
    const context = React.useContext(ChartContext);

    if (!context) {
        throw new Error('useChart must be used within a <ChartContainer />');
    }

    return context;
}

const ChartContainer = ({
    id,
    className,
    children,
    config,
    ...props
}: React.ComponentProps<'div'> & {
    config: ChartConfig;
    children: React.ComponentProps<
        typeof RechartsPrimitive.ResponsiveContainer
    >['children'];
}) => {
    const uniqueId = React.useId();
    const chartId = `chart-${id || uniqueId.replace(/:/g, '')}`;

    return (
        <ChartContext.Provider value={{ config }}>
            <div
                data-slot="chart"
                data-chart={chartId}
                /*
                 * The chart is the picture; the numbers live in the table beside
                 * it (DESIGN.md §8, L26-DS-06). So it is hidden from assistive
                 * technology rather than exposed twice.
                 *
                 * Without this, the accessible name of the svg was every axis tick
                 * glued together: "2026-052026-062026-072026-08050100150200". The
                 * review of 2026-08-08 found three such stops on `/analityka`, and
                 * none of them showed a focus ring, because the class list below
                 * sets `outline-hidden` on `.recharts-surface`, which is that very
                 * svg. Recharts made it focusable through `accessibilityLayer` and
                 * this container took the ring away.
                 *
                 * Every call site has to keep a text equivalent;
                 * `chart-text-equivalent.test.ts` fails if one does not.
                 */
                aria-hidden="true"
                className={cn(
                    "[&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-border/50 [&_.recharts-curve.recharts-tooltip-cursor]:stroke-border [&_.recharts-polar-grid_[stroke='#ccc']]:stroke-border [&_.recharts-radial-bar-background-sector]:fill-muted [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-muted [&_.recharts-reference-line_[stroke='#ccc']]:stroke-border flex aspect-video justify-center text-xs [&_.recharts-dot[stroke='#fff']]:stroke-transparent [&_.recharts-layer]:outline-hidden [&_.recharts-sector]:outline-hidden [&_.recharts-sector[stroke='#fff']]:stroke-transparent [&_.recharts-surface]:outline-hidden",
                    className,
                )}
                {...props}
            >
                <ChartStyle id={chartId} config={config} />
                <RechartsPrimitive.ResponsiveContainer>
                    {children}
                </RechartsPrimitive.ResponsiveContainer>
            </div>
        </ChartContext.Provider>
    );
};

/**
 * One block, not one per theme: every series colour is a `var(--chart-N)` that
 * `globals.css` already redefines under `.dark`, so a second block behind the
 * `.dark` selector emitted the same declarations twice.
 * `chart-tokens.test.ts` is what holds that promise for the CSS side.
 */
const ChartStyle = ({ id, config }: { id: string; config: ChartConfig }) => {
    const declarations = Object.entries(config)
        .filter(([, item]) => item.color)
        .map(([key, item]) => `  --color-${key}: ${item.color};`);

    if (!declarations.length) {
        return null;
    }

    return (
        <style
            dangerouslySetInnerHTML={{
                __html: `[data-chart=${id}] {\n${declarations.join('\n')}\n}`,
            }}
        />
    );
};

const ChartTooltip = RechartsPrimitive.Tooltip;

/**
 * The tooltip for the panel charts: a bold label, then one row per series with
 * a colour dot, its name and its value.
 *
 * `active`, `payload` and `label` are injected by the recharts `Tooltip` that
 * renders this as its `content`; recharts 3 moved the last two off the public
 * Tooltip props, so they are declared here.
 */
const ChartTooltipContent = ({
    active,
    payload,
    label,
}: React.ComponentProps<typeof RechartsPrimitive.Tooltip> & {
    payload?: ReadonlyArray<TooltipPayloadEntry>;
    label?: React.ReactNode;
}) => {
    const { config } = useChart();

    const tooltipLabel = React.useMemo(() => {
        if (!payload?.length) return null;

        const [item] = payload;
        const key = String(item?.dataKey || item?.name || 'value');
        const value =
            typeof label === 'string'
                ? safeGet(config, label)?.label || label
                : getPayloadConfigFromPayload(config, item, key)?.label;

        return value ? <div className="font-bold">{value}</div> : null;
    }, [label, payload, config]);

    if (!active || !payload?.length) {
        return null;
    }

    return (
        <div className="border-border/50 bg-background shadow-overlay grid min-w-32 items-start gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs">
            {tooltipLabel}
            <div className="grid gap-1.5">
                {payload
                    .filter((item) => item.type !== 'none')
                    .map((item) => {
                        const key = String(
                            item.name || item.dataKey || 'value',
                        );
                        const itemConfig = getPayloadConfigFromPayload(
                            config,
                            item,
                            key,
                        );
                        const indicatorColor = item.payload.fill || item.color;

                        return (
                            <div
                                key={String(item.dataKey)}
                                className="[&>svg]:text-muted-foreground flex w-full flex-wrap items-center gap-2 [&>svg]:size-2.5"
                            >
                                {itemConfig?.icon ? (
                                    <itemConfig.icon />
                                ) : (
                                    <div
                                        className="size-2.5 shrink-0 rounded-sm border-(--color-border) bg-(--color-bg)"
                                        style={
                                            {
                                                '--color-bg': indicatorColor,
                                                '--color-border':
                                                    indicatorColor,
                                            } as React.CSSProperties
                                        }
                                    />
                                )}
                                <div className="flex flex-1 items-center justify-between leading-none">
                                    <span className="text-muted-foreground">
                                        {itemConfig?.label || item.name}
                                    </span>
                                    {item.value && (
                                        <span className="text-foreground font-mono font-bold tabular-nums">
                                            {item.value.toLocaleString()}
                                        </span>
                                    )}
                                </div>
                            </div>
                        );
                    })}
            </div>
        </div>
    );
};

// Helper to extract item config from a payload.
function getPayloadConfigFromPayload(
    config: ChartConfig,
    payload: unknown,
    key: string,
) {
    if (typeof payload !== 'object' || payload === null) {
        return undefined;
    }

    const payloadPayload =
        'payload' in payload &&
        typeof payload.payload === 'object' &&
        payload.payload !== null
            ? payload.payload
            : undefined;

    let configLabelKey: string = key;

    if (
        key in payload &&
        typeof payload[key as keyof typeof payload] === 'string'
    ) {
        configLabelKey = payload[key as keyof typeof payload];
    } else if (
        payloadPayload &&
        key in payloadPayload &&
        typeof payloadPayload[key as keyof typeof payloadPayload] === 'string'
    ) {
        configLabelKey = payloadPayload[key as keyof typeof payloadPayload];
    }

    const isConfigKey = (value: string): value is keyof typeof config =>
        Object.hasOwn(config, value);

    if (isConfigKey(configLabelKey)) {
        return safeGet(config, configLabelKey);
    }

    if (isConfigKey(key)) {
        return safeGet(config, key);
    }

    return null;
}

export { ChartContainer, ChartTooltip, ChartTooltipContent };
