import type { MetricTileVariant } from './metric-tile-types';

export const getMetricTileClassName = (variant: MetricTileVariant) => {
    switch (variant) {
        case 'bordered':
            return 'rounded-xl border p-4';
        case 'soft':
            return 'rounded-xl border border-gray-100 bg-gray-50 p-3';
        case 'centered':
            return 'bg-card flex flex-col items-center rounded-xl border px-3 py-4 text-center';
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

export const getMetricTileLabelClassName = (variant: MetricTileVariant) => {
    switch (variant) {
        case 'card':
        case 'inline':
            return 'text-muted-foreground text-xs';
        case 'summary':
        case 'centered':
            return 'text-muted-foreground text-sm';
        case 'bordered':
            return 'text-sm font-bold';
        case 'soft':
            return 'text-xs text-gray-500';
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
            return 'text-sm';
        case 'soft':
            return 'text-lg font-bold text-gray-950';
        case 'inline':
            return 'text-foreground text-sm font-bold';
    }
};

export const getMetricTileIconClassName = (variant: MetricTileVariant) => {
    if (variant === 'card') return 'size-5 shrink-0';
    if (variant === 'inline') return 'size-3 shrink-0';

    return 'size-4 shrink-0';
};
