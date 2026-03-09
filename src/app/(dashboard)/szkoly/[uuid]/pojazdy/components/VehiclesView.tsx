import { Car } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

export const VehiclesView = ({
    schoolUuid,
}: {
    schoolUuid: string;
    canManageVehicles: boolean;
}) => (
    <div className="space-y-6">
        <DashboardHeader
            title="Pojazdy"
            icon={Car}
            iconColor="green"
            backLinkHref={`/szkoly/${schoolUuid}`}
            backLinkText="Wróć do strony głównej"
        />

        {/* <VehiclesDialogsController
            announcements={announcements}
            canManageAnnouncements={canManageAnnouncements}
        /> */}
    </div>
);
