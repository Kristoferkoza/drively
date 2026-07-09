import type { DriverZoneModerationStats as DriverZoneModerationStatsData } from '../lib/schemas';
import { ModerationAttentionSignalsCard } from './moderation-stats/ModerationAttentionSignalsCard';
import { ModerationPendingByKindCard } from './moderation-stats/ModerationPendingByKindCard';
import { ModerationPrimaryStatsGrid } from './moderation-stats/ModerationPrimaryStatsGrid';
import { ModerationRecentDecisionsCard } from './moderation-stats/ModerationRecentDecisionsCard';
import { ModerationRejectionReasonsCard } from './moderation-stats/ModerationRejectionReasonsCard';
import { ModerationStatsHeader } from './moderation-stats/ModerationStatsHeader';

interface DriverZoneModerationStatsProps {
    stats: DriverZoneModerationStatsData;
}

export const DriverZoneModerationStats = ({
    stats,
}: DriverZoneModerationStatsProps) => (
    <section className="space-y-4" aria-labelledby="driver-zone-stats-title">
        <ModerationStatsHeader />
        <ModerationPrimaryStatsGrid stats={stats} />

        <div className="grid gap-4 lg:grid-cols-3">
            <ModerationRecentDecisionsCard stats={stats} />
            <ModerationPendingByKindCard stats={stats} />
            <ModerationAttentionSignalsCard stats={stats} />
        </div>

        <ModerationRejectionReasonsCard stats={stats} />
    </section>
);
