import { cn } from '@/lib/cn';

import {
    getMetricTileIconClassName,
    getMetricTileLabelClassName,
    getMetricTileValueClassName,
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

type MetricHelperProps = Pick<
    MetricTileBodyProps,
    'helper' | 'helperClassName'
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
            <p
                className={cn(
                    getMetricTileLabelClassName(variant),
                    labelClassName,
                )}
            >
                {label}
            </p>
        );
    }

    return (
        <div
            className={cn(
                'flex items-center gap-2',
                getMetricTileLabelClassName(variant),
                labelClassName,
            )}
        >
            <Icon
                className={cn(
                    getMetricTileIconClassName(variant),
                    iconClassName,
                )}
                aria-hidden="true"
            />
            <span>{label}</span>
        </div>
    );
};

const MetricValue = ({ value, variant, valueClassName }: MetricValueProps) => (
    <p className={cn(getMetricTileValueClassName(variant), valueClassName)}>
        {value}
    </p>
);

const MetricHelper = ({ helper, helperClassName }: MetricHelperProps) => {
    if (!helper) return null;

    return (
        <p
            className={cn(
                'text-muted-foreground mt-1 text-xs',
                helperClassName,
            )}
        >
            {helper}
        </p>
    );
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
                                getMetricTileIconClassName(variant),
                                props.iconClassName,
                            )}
                            aria-hidden="true"
                        />
                    </div>
                )}
                {/* min-w-0: the value is often a formatted amount, which Intl
                    builds as one unbreakable token. Without this the text
                    block cannot shrink inside the flex row and long values run
                    out of the tile. */}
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

    if (variant === 'centered') {
        return (
            <>
                <MetricValue {...props} variant={variant} />
                <MetricLabel {...props} variant={variant} />
                <MetricHelper {...props} />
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
