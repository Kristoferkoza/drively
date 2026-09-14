import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { WEEKDAYS, type TimeRange } from '@/lib/time';
import { getDayLabel } from '@/lib/time/utils';
import { safeGet } from '@/utils/safe-get';

import type { StaffMemberDetails } from '../lib/schemas';

interface StaffAvailabilityCardProps {
    weeklyAvailability: StaffMemberDetails['weeklyAvailability'];
}

export const StaffAvailabilityCard = ({
    weeklyAvailability,
}: StaffAvailabilityCardProps) => (
    <Card>
        <CardHeader>
            <CardTitle>Dostępność tygodniowa</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
            {WEEKDAYS.map((day) => {
                const availability = safeGet(weeklyAvailability, day);

                return (
                    <div
                        key={day}
                        className="flex justify-between gap-3 border-b pb-2 last:border-0 last:pb-0"
                    >
                        <span className="font-bold capitalize">
                            {getDayLabel(day)}
                        </span>
                        <span className="text-muted-foreground text-right">
                            {availability?.enabled &&
                            availability.ranges.length > 0
                                ? availability.ranges
                                      .map(
                                          (range: TimeRange) =>
                                              `${range.from}-${range.to}`,
                                      )
                                      .join(', ')
                                : 'Niedostępny'}
                        </span>
                    </div>
                );
            })}
        </CardContent>
    </Card>
);
