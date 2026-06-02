import { Building2 } from 'lucide-react';

import { Separator } from '@/components/ui/separator';

import type { WeeklyAvailability } from '@/lib/time';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';
import type { SchoolDetails } from '../../lib/schemas';
import { SchoolAvailabilitySummary } from './school-info-card/SchoolAvailabilitySummary';
import { SchoolContactVisibilityCard } from './school-info-card/SchoolContactVisibilityCard';
import { SchoolProfileActions } from './school-info-card/SchoolProfileActions';
import { SchoolProfileImagePreview } from './school-info-card/SchoolProfileImagePreview';
import { SchoolProfileOverview } from './school-info-card/SchoolProfileOverview';

interface SchoolInfoCardProps {
    schoolDetails: SchoolDetails;
    availability: WeeklyAvailability;
}

export const SchoolInfoCard = ({
    schoolDetails,
    availability,
}: SchoolInfoCardProps) => (
    <DashboardCardWrapper
        title="Informacje o szkole"
        schoolUuid={schoolDetails.uuid}
        icon={Building2}
        iconColor="gray"
        contentClassName="px-4 sm:px-3 pt-2"
        headerRight={<SchoolProfileActions schoolUuid={schoolDetails.uuid} />}
    >
        <div className="space-y-5">
            <SchoolProfileImagePreview schoolDetails={schoolDetails} />

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
                <SchoolProfileOverview schoolDetails={schoolDetails} />
                <SchoolContactVisibilityCard schoolDetails={schoolDetails} />
            </div>

            <Separator />

            <SchoolAvailabilitySummary availability={availability} />
        </div>
    </DashboardCardWrapper>
);
