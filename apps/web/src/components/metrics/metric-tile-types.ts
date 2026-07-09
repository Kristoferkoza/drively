import type { ReactNode } from 'react';

import type { LucideIcon } from 'lucide-react';

export type MetricTileVariant =
    | 'card'
    | 'summary'
    | 'bordered'
    | 'soft'
    | 'centered'
    | 'inline';

export interface MetricTileProps {
    label: ReactNode;
    value: ReactNode;
    helper?: ReactNode;
    icon?: LucideIcon;
    variant?: MetricTileVariant;
    className?: string;
    contentClassName?: string;
    labelClassName?: string;
    valueClassName?: string;
    helperClassName?: string;
    iconClassName?: string;
}

export type MetricTileBodyProps = Omit<
    MetricTileProps,
    'className' | 'contentClassName' | 'variant'
> & {
    variant: MetricTileVariant;
};
