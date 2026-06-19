import { Clock } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { WeeklyAvailabilityHours } from '@/components/time/WeeklyAvailabilityHours';

import type { WeeklyAvailability } from '@/lib/time';

export const SchoolAvailabilitySummary = ({
    availability,
}: {
    availability: WeeklyAvailability;
}) => (
    <div className="space-y-2">
        <IconText icon={Clock} className="px-2 sm:px-3" iconClassName="size-4">
            Godziny dostępności do planowania lekcji
        </IconText>

        <WeeklyAvailabilityHours
            availability={availability}
            dayLabelVariant="short"
        />
    </div>
);
