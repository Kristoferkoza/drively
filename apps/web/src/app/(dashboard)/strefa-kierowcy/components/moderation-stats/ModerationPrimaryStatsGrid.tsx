import { MetricTile } from '@/components/metrics';

import type { DriverZoneModerationStats } from '../../lib/schemas';
import { getModerationPrimaryStats } from './moderation-stats-helpers';

interface ModerationPrimaryStatsGridProps {
    stats: DriverZoneModerationStats;
}

export const ModerationPrimaryStatsGrid = ({
    stats,
}: ModerationPrimaryStatsGridProps) => (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {getModerationPrimaryStats(stats).map((item) => (
            <MetricTile
                key={item.label}
                variant="card"
                icon={item.icon}
                label={item.label}
                value={item.value}
                helper={item.description}
            />
        ))}
    </div>
);
