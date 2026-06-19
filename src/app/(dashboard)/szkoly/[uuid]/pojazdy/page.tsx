import { getLicenseCategories } from '@/lib/category/api';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { VehiclesAreaShell } from './components/VehiclesAreaShell';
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
        <VehiclesAreaShell
            schoolUuid={uuid}
            permissions={access.schoolDetails.permissions}
            categories={categories}
            canManageVehicles={access.canManageVehicles}
        >
            <VehiclesList
                schoolUuid={uuid}
                vehicles={vehicles}
                canManageVehicles={access.canManageVehicles}
                categories={categories}
            />
        </VehiclesAreaShell>
    );
}
