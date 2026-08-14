import type { MetricTileVariant } from './metric-tile-types';

// Tiles inside a card have radius 0, "Tablica": radius shrinks toward the
// interior (4px section surface, 0 for the interior).
export const getMetricTileClassName = (variant: MetricTileVariant) => {
    switch (variant) {
        case 'bordered':
            return 'rounded-none border p-4';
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
        case 'inline':
            return '';
    }
};

// The metric label speaks in caps (text-label role), the value stays the
// hero in the body typeface with tabular figures (ADR "Tablica", pt. 3-4).
// Every variant says it the same way, so the parameter is inert; it stays
// because all three call sites pass one and the typography test asserts on it.
export const getMetricTileLabelClassName = (_variant: MetricTileVariant) =>
    'font-heading text-label text-muted-foreground uppercase';

export const getMetricTileValueClassName = (variant: MetricTileVariant) => {
    switch (variant) {
        case 'card':
            return 'text-xl font-bold tabular-nums';
        case 'summary':
            return 'text-2xl font-bold tabular-nums';
        case 'bordered':
            return 'text-sm tabular-nums';
        case 'inline':
            return 'text-foreground text-sm font-bold tabular-nums';
    }
};

export const getMetricTileIconClassName = (variant: MetricTileVariant) => {
    if (variant === 'card') return 'size-5 shrink-0';
    if (variant === 'inline') return 'size-3 shrink-0';

    return 'size-4 shrink-0';
};
