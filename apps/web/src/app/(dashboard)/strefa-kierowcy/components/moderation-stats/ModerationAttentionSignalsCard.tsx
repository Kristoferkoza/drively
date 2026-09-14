import { AlertTriangle } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { DriverZoneModerationStats } from '../../lib/schemas';
import { getOldestPendingSubmissionLabel } from './moderation-stats-helpers';

interface ModerationAttentionSignalsCardProps {
    stats: DriverZoneModerationStats;
}

export const ModerationAttentionSignalsCard = ({
    stats,
}: ModerationAttentionSignalsCardProps) => (
    <Card>
        <CardHeader>
            <CardTitle className="text-base">
                Sygnały wymagające uwagi
            </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
            <div className="space-y-1 rounded-md border p-3">
                <IconText icon={AlertTriangle} size="sm">
                    <p className="font-bold">Najstarsze oczekujące</p>
                </IconText>
                <p className="text-muted-foreground">
                    {getOldestPendingSubmissionLabel(
                        stats.oldestPendingSubmissionCreatedAt,
                    )}
                </p>
            </div>
        </CardContent>
    </Card>
);
