import { cn } from '@/lib/cn';

import {
    METRIC_TILE_LABEL_CLASS_NAME,
    getMetricTileStyles,
} from './metric-tile-styles';
import type { MetricTileBodyProps } from './metric-tile-types';

type MetricLabelProps = Pick<
    MetricTileBodyProps,
    'icon' | 'label' | 'labelClassName' | 'iconClassName' | 'variant'
>;

type MetricValueProps = Pick<
    MetricTileBodyProps,
    'value' | 'valueClassName' | 'variant'
>;

const MetricLabel = ({
    icon: Icon,
    label,
    variant,
    labelClassName,
    iconClassName,
}: MetricLabelProps) => {
    if (!Icon) {
        return (
            <p className={cn(METRIC_TILE_LABEL_CLASS_NAME, labelClassName)}>
                {label}
            </p>
        );
    }

    return (
        <div
            className={cn(
                'flex items-center gap-2',
                METRIC_TILE_LABEL_CLASS_NAME,
                labelClassName,
            )}
        >
            <Icon
                className={cn(getMetricTileStyles(variant).icon, iconClassName)}
                aria-hidden="true"
            />
            <span>{label}</span>
        </div>
    );
};

const MetricValue = ({ value, variant, valueClassName }: MetricValueProps) => (
    <p className={cn(getMetricTileStyles(variant).value, valueClassName)}>
        {value}
    </p>
);

const MetricHelper = ({ helper }: Pick<MetricTileBodyProps, 'helper'>) => {
    if (!helper) return null;

    return <p className="text-muted-foreground mt-1 text-xs">{helper}</p>;
};

export const MetricTileBody = ({ variant, ...props }: MetricTileBodyProps) => {
    const { icon: Icon } = props;

    if (variant === 'card') {
        return (
            <>
                {Icon && (
                    <div className="bg-muted flex size-10 items-center justify-center rounded-full">
                        <Icon
                            className={cn(
                                getMetricTileStyles(variant).icon,
                                props.iconClassName,
                            )}
                            aria-hidden="true"
                        />
                    </div>
                )}
                {/* min-w-0: Intl formats an amount as one unbreakable token,
                    and without it a long value runs out of the tile. */}
                <div className="min-w-0">
                    <MetricLabel
                        {...props}
                        variant={variant}
                        icon={undefined}
                    />
                    <MetricValue {...props} variant={variant} />
                    <MetricHelper {...props} />
                </div>
            </>
        );
    }

    return (
        <>
            <MetricLabel {...props} variant={variant} />
            <MetricValue {...props} variant={variant} />
            <MetricHelper {...props} />
        </>
    );
};
