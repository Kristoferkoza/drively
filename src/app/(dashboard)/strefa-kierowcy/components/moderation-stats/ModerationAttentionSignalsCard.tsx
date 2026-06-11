import { AlertTriangle, CheckCircle2 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { DriverZoneModerationStats } from '../../lib/schemas';
import {
    formatModerationCount,
    getOldestPendingSubmissionLabel,
} from './moderationStatsHelpers';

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
            <div className="space-y-1 rounded-lg border p-3">
                <div className="flex items-center gap-2">
                    <AlertTriangle
                        className="text-muted-foreground size-4"
                        aria-hidden="true"
                    />
                    <p className="font-bold">Najstarsze oczekujące</p>
                </div>
                <p className="text-muted-foreground">
                    {getOldestPendingSubmissionLabel(
                        stats.oldestPendingSubmissionCreatedAt,
                    )}
                </p>
            </div>

            {stats.mostReportedPost ? (
                <div className="space-y-2 rounded-lg border p-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="warning">
                            {formatModerationCount(
                                stats.mostReportedPost.reportCount,
                            )}{' '}
                            zgłoszeń
                        </Badge>
                        <Badge variant="secondary">
                            {stats.mostReportedPost.kindLabel}
                        </Badge>
                    </div>
                    <p className="font-bold">{stats.mostReportedPost.title}</p>
                </div>
            ) : (
                <div className="space-y-1 rounded-lg border p-3">
                    <div className="flex items-center gap-2">
                        <CheckCircle2
                            className="text-muted-foreground size-4"
                            aria-hidden="true"
                        />
                        <p className="font-bold">Brak otwartych zgłoszeń</p>
                    </div>
                    <p className="text-muted-foreground">
                        Aktualnie nie ma treści zgłoszonych przez użytkowników.
                    </p>
                </div>
            )}
        </CardContent>
    </Card>
);
