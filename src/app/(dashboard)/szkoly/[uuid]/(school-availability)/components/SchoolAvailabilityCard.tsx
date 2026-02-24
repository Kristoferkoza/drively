import { WeeklyAvailabilityHours } from '@/components/time/WeeklyAvailabilityHours';

import { CardWrapper } from '../../components/CardWrapper';
import { mockSchoolAvailability } from '../lib/mock';

export const SchoolAvailabilityCard = () => {
    return (
        <CardWrapper title="Godziny otwarcia" contentClassName='px-4 sm:px-3' schoolUuid='10' href='ustawienia'>
            <WeeklyAvailabilityHours
                availability={mockSchoolAvailability}
                dayLabelVariant="short"
            />
        </CardWrapper>
    );
};
