import { DashboardHeader } from '@/components/DashboardHeader';
import { Car } from 'lucide-react';

export default async function VehiclesPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    // TODO: podmień na realne uprawnienia
    // const canManageVehicles = true;

    return (
        <div className="space-y-6">
        <DashboardHeader
            title="Pojazdy"
            icon={Car}
            iconColor="green"
            backLinkHref={`/szkoly/${uuid}`}
            backLinkText="Wróć do strony głównej"
        />

        {/* <VehiclesDialogsController
            announcements={announcements}
            canManageAnnouncements={canManageAnnouncements}
        /> */}
    </div>
    );
}
