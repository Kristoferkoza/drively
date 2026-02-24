import { WeeklyAvailabilityHours } from '@/components/time/WeeklyAvailabilityHours';

import { CardWrapper } from '../../components/CardWrapper';
import { mockSchoolAvailability } from '../lib/mock';

export const SchoolAvailabilityCard = ({ schoolUuid }: { schoolUuid: string }) => {
    return (
        <CardWrapper title="Godziny otwarcia" contentClassName='px-4 sm:px-3' schoolUuid={schoolUuid} href='ustawienia'>
            <WeeklyAvailabilityHours
                availability={mockSchoolAvailability}
                dayLabelVariant="short"
            />
        </CardWrapper>
    );
};
