import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { DriverZoneModerationStats } from '../../lib/schemas';
import { formatModerationCount } from './moderation-stats-helpers';

interface ModerationRejectionReasonsCardProps {
    stats: DriverZoneModerationStats;
}

export const ModerationRejectionReasonsCard = ({
    stats,
}: ModerationRejectionReasonsCardProps) => {
    if (stats.rejectionReasons.length === 0) return null;

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base">
                    Najczęstsze powody odrzuceń z ostatnich 30 dni
                </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
                {stats.rejectionReasons.map((item) => (
                    <Badge key={item.value} variant="destructive">
                        {item.label}: {formatModerationCount(item.count)}
                    </Badge>
                ))}
            </CardContent>
        </Card>
    );
};
