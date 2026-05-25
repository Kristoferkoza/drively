import { Car } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { VehicleDialog } from './components/VehicleDialog';
import { VehiclesList } from './components/VehiclesList';
import { getSchoolVehicles } from './lib/service';

export default async function VehiclesPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const [access, vehicles] = await Promise.all([
        getSchoolAccessOrNotFound(uuid, { requireGroupsAny: ['vehicleView'] }),
        getSchoolVehicles(uuid),
    ]);

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Pojazdy"
                description="Zarządzaj flotą szkoły używaną przy planowaniu jazd."
                icon={Car}
                iconColor="green"
                backLinkHref={`/szkoly/${uuid}`}
                backLinkText="Wróć do strony głównej"
            >
                {access.canManageVehicles && <VehicleDialog schoolUuid={uuid} />}
            </DashboardHeader>

            <VehiclesList
                schoolUuid={uuid}
                vehicles={vehicles}
                canManageVehicles={access.canManageVehicles}
            />
        </div>
    );
}
