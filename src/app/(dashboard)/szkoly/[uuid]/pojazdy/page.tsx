import { Car } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getLicenseCategories } from '@/lib/category/api';
import { schoolRoutes } from '@/lib/routes';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { VehicleDialog } from './components/VehicleDialog';
import { VehiclesList } from './components/VehiclesList';
import { getSchoolVehicles } from './lib/api';

export default async function VehiclesPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const [access, vehicles, categories] = await Promise.all([
        getSchoolAccessOrNotFound(uuid, { requireGroupsAny: ['vehicleView'] }),
        getSchoolVehicles(uuid),
        getLicenseCategories(),
    ]);

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Pojazdy"
                description="Zarządzaj flotą szkoły używaną przy planowaniu jazd."
                icon={Car}
                iconColor="green"
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolUuid: uuid,
                })}
                backLinkText="Wróć do strony głównej"
            >
                {access.canManageVehicles && (
                    <VehicleDialog schoolUuid={uuid} categories={categories} />
                )}
            </DashboardHeader>

            <VehiclesList
                schoolUuid={uuid}
                vehicles={vehicles}
                canManageVehicles={access.canManageVehicles}
                categories={categories}
            />
        </div>
    );
}
