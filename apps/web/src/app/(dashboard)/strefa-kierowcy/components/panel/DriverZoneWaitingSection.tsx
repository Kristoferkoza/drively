import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { DriverZoneWaitingTrack } from '../../lib/panel/waitingTracks';

interface DriverZoneWaitingSectionProps {
    tracks: DriverZoneWaitingTrack[];
}

export const DriverZoneWaitingSection = ({
    tracks,
}: DriverZoneWaitingSectionProps) => {
    if (tracks.length === 0) return null;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Czekasz na</CardTitle>
            </CardHeader>
            <CardContent className="divide-border divide-y p-0">
                {tracks.map((track) => (
                    <div key={track.key} className="space-y-2 px-6 py-4">
                        <div className="flex flex-wrap items-center gap-2">
                            <Badge
                                variant={
                                    track.isOverdue ? 'warning' : 'secondary'
                                }
                                showIcon={false}
                            >
                                {track.ownerLabel}
                            </Badge>
                            <p className="min-w-0 font-bold">{track.subject}</p>
                        </div>

                        {track.since && (
                            <p className="text-muted-foreground text-xs tabular-nums">
                                Od <DateTime date={track.since} format="date" />
                            </p>
                        )}

                        <p className="text-muted-foreground text-sm">
                            {track.typical}
                        </p>

                        {track.isOverdue && (
                            <p className="text-warning-text text-sm font-bold">
                                {track.nudge}
                            </p>
                        )}
                    </div>
                ))}
            </CardContent>
        </Card>
    );
};
