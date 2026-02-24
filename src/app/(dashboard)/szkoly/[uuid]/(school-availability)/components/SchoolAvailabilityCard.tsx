import { WeeklyAvailabilityHours } from '@/components/time/WeeklyAvailabilityHours';

import { CardWrapper } from '../../components/CardWrapper';
import { mockSchoolAvailability } from '../lib/mock';

export const SchoolAvailabilityCard = () => {
    return (
        <CardWrapper title="Godziny otwarcia szkoły">
            <WeeklyAvailabilityHours
                availability={mockSchoolAvailability}
                dayLabelVariant="short"
                showClosedDays
                className="space-y-1"
            />
        </CardWrapper>
    );
};
