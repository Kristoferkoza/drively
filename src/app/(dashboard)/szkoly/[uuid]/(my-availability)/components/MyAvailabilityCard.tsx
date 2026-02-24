import { WeeklyAvailabilityHours } from '@/components/time/WeeklyAvailabilityHours';

import { CardWrapper } from '../../components/CardWrapper';
import { mockMyAvailability } from '../lib/mock';

export const MyAvailabilityCard = () => {
    return (
        <CardWrapper title="Mój grafik">
            <WeeklyAvailabilityHours
                availability={mockMyAvailability}
                dayLabelVariant="short"
                showClosedDays
                className="space-y-1"
            />
        </CardWrapper>
    );
};
