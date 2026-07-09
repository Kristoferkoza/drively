import { Card, CardContent } from '@/components/ui/card';

import type { DriverZoneModerationStats } from '../../lib/schemas';
import { getModerationPrimaryStats } from './moderationStatsHelpers';

interface ModerationPrimaryStatsGridProps {
    stats: DriverZoneModerationStats;
}

export const ModerationPrimaryStatsGrid = ({
    stats,
}: ModerationPrimaryStatsGridProps) => (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {getModerationPrimaryStats(stats).map((item) => {
            const Icon = item.icon;

            return (
                <Card key={item.label}>
                    <CardContent className="flex items-start gap-3 p-4">
                        <div className="bg-muted rounded-lg p-2">
                            <Icon
                                className="text-muted-foreground size-5"
                                aria-hidden="true"
                            />
                        </div>
                        <div className="min-w-0 space-y-1">
                            <p className="text-muted-foreground text-sm">
                                {item.label}
                            </p>
                            <p className="text-2xl font-bold">{item.value}</p>
                            <p className="text-muted-foreground text-xs">
                                {item.description}
                            </p>
                        </div>
                    </CardContent>
                </Card>
            );
        })}
    </div>
);
