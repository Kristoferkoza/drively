import type { MetricTileVariant } from './metric-tile-types';

// Tiles inside a card have radius 0, "Tablica": radius shrinks toward the
// interior (4px section surface, 0 for the interior).
export const getMetricTileClassName = (variant: MetricTileVariant) => {
    switch (variant) {
        case 'bordered':
            return 'rounded-none border p-4';
        case 'soft':
            return 'rounded-none border border-border bg-muted/40 p-3';
        case 'centered':
            return 'bg-card flex flex-col items-center rounded-none border px-3 py-4 text-center';
        case 'card':
        case 'summary':
        case 'inline':
            return '';
    }
};

export const getMetricTileContentClassName = (variant: MetricTileVariant) => {
    switch (variant) {
        case 'card':
            return 'flex items-center gap-3 p-4';
        case 'summary':
            return 'space-y-1 p-4';
        case 'bordered':
            return 'space-y-2';
        case 'soft':
        case 'centered':
            return 'space-y-1';
        case 'inline':
            return '';
    }
};

// The metric label speaks in caps (text-label role), the value stays the
// hero in the body typeface with tabular figures (ADR "Tablica", pt. 3-4).
export const getMetricTileLabelClassName = (variant: MetricTileVariant) => {
    switch (variant) {
        case 'card':
        case 'inline':
        case 'summary':
        case 'centered':
        case 'bordered':
        case 'soft':
            return 'font-heading text-label text-muted-foreground uppercase';
    }
};

export const getMetricTileValueClassName = (variant: MetricTileVariant) => {
    switch (variant) {
        case 'card':
            return 'text-xl font-bold tabular-nums';
        case 'summary':
        case 'centered':
            return 'text-2xl font-bold tabular-nums';
        case 'bordered':
            return 'text-sm tabular-nums';
        case 'soft':
            return 'text-foreground text-lg font-bold tabular-nums';
        case 'inline':
            return 'text-foreground text-sm font-bold tabular-nums';
    }
};

export const getMetricTileIconClassName = (variant: MetricTileVariant) => {
    if (variant === 'card') return 'size-5 shrink-0';
    if (variant === 'inline') return 'size-3 shrink-0';

    return 'size-4 shrink-0';
};
