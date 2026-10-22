import { Card, CardContent } from '@/components/ui/card';

import { cn } from '@/lib/cn';

import { MetricTileBody } from './MetricTileBody';
import { getMetricTileStyles } from './metric-tile-styles';
import type { MetricTileProps } from './metric-tile-types';

export const MetricTile = ({
    variant = 'card',
    className,
    ...props
}: MetricTileProps) => {
    const { tile, content } = getMetricTileStyles(variant);

    if (variant === 'card' || variant === 'summary') {
        // Both variants sit on the neutral card surface. The pastel fill used
        // to mark `summary` made neighbouring tabs of one module look like two
        // different products, and the tint carried no state of its own.
        return (
            <Card className={className}>
                <CardContent className={content}>
                    <MetricTileBody variant={variant} {...props} />
                </CardContent>
            </Card>
        );
    }

    return (
        <div className={cn(tile, className)}>
            <div className={content}>
                <MetricTileBody variant={variant} {...props} />
            </div>
        </div>
    );
};
