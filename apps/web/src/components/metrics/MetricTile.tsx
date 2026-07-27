import { Card, CardContent } from '@/components/ui/card';

import { cn } from '@/lib/cn';

import { MetricTileBody } from './MetricTileBody';
import {
    getMetricTileClassName,
    getMetricTileContentClassName,
} from './metric-tile-styles';
import type { MetricTileProps } from './metric-tile-types';

export const MetricTile = ({
    variant = 'card',
    className,
    contentClassName,
    ...props
}: MetricTileProps) => {
    if (variant === 'card' || variant === 'summary') {
        // Both variants sit on the neutral card surface. The pastel fill used
        // to mark `summary` made neighbouring tabs of one module look like two
        // different products, and the tint carried no state of its own.
        return (
            <Card className={className}>
                <CardContent
                    className={cn(
                        getMetricTileContentClassName(variant),
                        contentClassName,
                    )}
                >
                    <MetricTileBody variant={variant} {...props} />
                </CardContent>
            </Card>
        );
    }

    return (
        <div className={cn(getMetricTileClassName(variant), className)}>
            <div
                className={cn(
                    getMetricTileContentClassName(variant),
                    contentClassName,
                )}
            >
                <MetricTileBody variant={variant} {...props} />
            </div>
        </div>
    );
};
