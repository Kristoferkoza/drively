import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { DriverZoneModerationStats } from '../../lib/schemas';
import { formatModerationCount } from './moderation-stats-helpers';

interface ModerationPendingByKindCardProps {
    stats: DriverZoneModerationStats;
}

export const ModerationPendingByKindCard = ({
    stats,
}: ModerationPendingByKindCardProps) => (
    <Card>
        <CardHeader>
            <CardTitle className="text-base">Oczekujące według typu</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
            {stats.pendingByKind.map((item) => (
                <div
                    key={item.value}
                    className="flex items-center justify-between gap-3 rounded-none border p-3"
                >
                    <span>{item.label}</span>
                    <Badge variant={item.count > 0 ? 'pending' : 'secondary'}>
                        {formatModerationCount(item.count)}
                    </Badge>
                </div>
            ))}
        </CardContent>
    </Card>
);
