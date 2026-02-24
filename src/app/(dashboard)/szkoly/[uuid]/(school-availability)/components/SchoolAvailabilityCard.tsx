import { WeeklyAvailabilityHours } from '@/components/time/WeeklyAvailabilityHours';

import { CardWrapper } from '../../components/CardWrapper';
import { mockSchoolAvailability } from '../lib/mock';

export const SchoolAvailabilityCard = () => {
    return (
        <CardWrapper title="Godziny otwarcia">
            <WeeklyAvailabilityHours
                availability={mockSchoolAvailability}
                dayLabelVariant="short"
            />
        </CardWrapper>
    );
};
