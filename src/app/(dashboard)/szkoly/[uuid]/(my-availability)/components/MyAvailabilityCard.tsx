import { Clock } from 'lucide-react';

import { WeeklyAvailabilityHours } from '@/components/time/WeeklyAvailabilityHours';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';
import { mockMyAvailability } from '../lib/mock';

export const MyAvailabilityCard = ({ schoolUuid }: { schoolUuid: string }) => {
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
                availability={mockMyAvailability}
                dayLabelVariant="short"
                showClosedDays={false}
            />
        </DashboardCardWrapper>
    );
};
