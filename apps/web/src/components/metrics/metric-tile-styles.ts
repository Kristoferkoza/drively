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

// Tighter on a phone, where two tiles share a row above the list they summarise.
export const getMetricTileContentClassName = (variant: MetricTileVariant) => {
    switch (variant) {
        case 'card':
            return 'flex items-center gap-2 p-3 sm:gap-3 sm:p-4';
        case 'summary':
            return 'space-y-1 p-3 sm:p-4';
        case 'bordered':
            return 'space-y-2';
        case 'inline':
            return '';
    }
};

// The parameter is inert (every variant labels the same way); it stays because
// all three call sites pass one and the typography test asserts on it.
export const getMetricTileLabelClassName = (_variant: MetricTileVariant) =>
    'font-heading text-label text-muted-foreground uppercase';

export const getMetricTileValueClassName = (variant: MetricTileVariant) => {
    switch (variant) {
        case 'card':
            return 'text-lg font-bold tabular-nums sm:text-xl';
        case 'summary':
            return 'text-xl font-bold tabular-nums sm:text-2xl';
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
