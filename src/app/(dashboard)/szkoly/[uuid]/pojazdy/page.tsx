import { Car } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { WorkInProgress } from '@/components/WorkInProgress';
import { getSchoolAccessOrNotFound } from '../lib/access';

export default async function VehiclesPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;

    await getSchoolAccessOrNotFound(uuid, { requireAny: ['canViewVehicles'] });

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Pojazdy"
                icon={Car}
                iconColor="green"
                backLinkHref={`/szkoly/${uuid}`}
                backLinkText="Wróć do strony głównej"
            />

            <WorkInProgress />
        </div>
    );
}
