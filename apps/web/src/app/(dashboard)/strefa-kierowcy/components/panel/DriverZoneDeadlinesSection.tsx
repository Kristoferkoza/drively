import { DateTime } from '@/components/time/DateTime';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { DriverZoneDeadline } from '../../lib/panel/deadlines';

interface DriverZoneDeadlinesSectionProps {
    deadlines: DriverZoneDeadline[];
}

export const DriverZoneDeadlinesSection = ({
    deadlines,
}: DriverZoneDeadlinesSectionProps) => {
    if (deadlines.length === 0) return null;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Terminy</CardTitle>
            </CardHeader>
            <CardContent className="divide-border divide-y p-0">
                {deadlines.map((deadline) => (
                    <div
                        key={deadline.key}
                        className="flex flex-col gap-1 px-6 py-4 sm:flex-row sm:items-baseline sm:justify-between"
                    >
                        <p className="font-bold">{deadline.label}</p>

                        <div className="sm:text-right">
                            <p className="text-sm tabular-nums">
                                <DateTime
                                    date={deadline.at}
                                    format={
                                        deadline.kind === 'REMINDER'
                                            ? 'date'
                                            : 'datetime'
                                    }
                                />
                            </p>
                            {deadline.freeCancelUntil && (
                                // The most common way a candidate loses money.
                                <p className="text-muted-foreground text-xs tabular-nums">
                                    Bezpłatne odwołanie do{' '}
                                    <DateTime
                                        date={deadline.freeCancelUntil}
                                        format="date"
                                    />
                                </p>
                            )}
                        </div>
                    </div>
                ))}
            </CardContent>
        </Card>
    );
};
