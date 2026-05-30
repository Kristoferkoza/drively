import { Clock } from 'lucide-react';

import { WeeklyAvailabilityHours } from '@/components/time/WeeklyAvailabilityHours';

import type { WeeklyAvailability } from '@/lib/time';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';

export const MyAvailabilityCard = ({
    schoolUuid,
    availability,
}: {
    schoolUuid: string;
    availability: WeeklyAvailability;
}) => {
    return (
        <DashboardCardWrapper
            title="Mój grafik"
            schoolUuid={schoolUuid}
            href="dostepnosc"
            icon={Clock}
            iconColor="green"
            contentClassName="px-4 sm:px-3"
        >
            <WeeklyAvailabilityHours
                availability={availability}
                dayLabelVariant="short"
                showClosedDays={false}
            />
        </DashboardCardWrapper>
    );
};
