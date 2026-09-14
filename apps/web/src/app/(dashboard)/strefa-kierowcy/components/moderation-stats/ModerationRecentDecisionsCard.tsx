import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { DriverZoneModerationStats } from '../../lib/schemas';
import { formatModerationCount } from './moderation-stats-helpers';

interface ModerationRecentDecisionsCardProps {
    stats: DriverZoneModerationStats;
}

export const ModerationRecentDecisionsCard = ({
    stats,
}: ModerationRecentDecisionsCardProps) => {
    const items = [
        {
            label: 'Opublikowano',
            value: formatModerationCount(stats.publishedLast7DaysCount),
        },
        {
            label: 'Odrzucono',
            value: formatModerationCount(stats.rejectedLast7DaysCount),
        },
        {
            label: 'Zarchiwizowano',
            value: formatModerationCount(stats.archivedLast7DaysCount),
        },
    ];

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base">
                    Decyzje z ostatnich 7 dni
                </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm sm:grid-cols-3 lg:grid-cols-1">
                {items.map((item) => (
                    <div key={item.label} className="rounded-none border p-3">
                        <p className="text-muted-foreground">{item.label}</p>
                        <p className="text-xl font-bold">{item.value}</p>
                    </div>
                ))}
            </CardContent>
        </Card>
    );
};
