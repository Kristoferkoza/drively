import { WeeklyAvailabilityHours } from '@/components/time/WeeklyAvailabilityHours';

import { CardWrapper } from '../../components/CardWrapper';
import { mockMyAvailability } from '../lib/mock';

export const MyAvailabilityCard = () => {
    return (
        <CardWrapper title="Mój grafik" contentClassName='px-4 sm:px-3' schoolUuid='10' href='dostepnosc'>
            <WeeklyAvailabilityHours
                availability={mockMyAvailability}
                dayLabelVariant="short"
                showClosedDays={false}
            />
        </CardWrapper>
    );
};
