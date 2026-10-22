import { safeGet } from '@/utils/safe-get';

import type { MetricTileVariant } from './metric-tile-types';

interface MetricTileStyles {
    /** The wrapper of the variants that do not render as a Card. */
    tile: string;
    content: string;
    value: string;
    icon: string;
}

const METRIC_TILE_STYLES = {
    card: {
        tile: '',
        // Tighter on a phone, where two tiles share a row above the list they summarise.
        content: 'flex items-center gap-2 p-3 sm:gap-3 sm:p-4',
        value: 'text-lg font-bold tabular-nums sm:text-xl',
        icon: 'size-5 shrink-0',
    },
    summary: {
        tile: '',
        content: 'space-y-1 p-3 sm:p-4',
        value: 'text-xl font-bold tabular-nums sm:text-2xl',
        icon: 'size-4 shrink-0',
    },
    bordered: {
        // Radius 0 inside a card: "Tablica" shrinks the radius toward the interior.
        tile: 'rounded-none border p-4',
        content: 'space-y-2',
        value: 'text-sm tabular-nums',
        icon: 'size-4 shrink-0',
    },
    inline: {
        tile: '',
        content: '',
        value: 'text-foreground text-sm font-bold tabular-nums',
        icon: 'size-3 shrink-0',
    },
} as const satisfies Record<MetricTileVariant, MetricTileStyles>;

export const getMetricTileStyles = (variant: MetricTileVariant) =>
    safeGet(METRIC_TILE_STYLES, variant) ?? METRIC_TILE_STYLES.card;

export const METRIC_TILE_LABEL_CLASS_NAME =
    'font-heading text-label text-muted-foreground uppercase';
