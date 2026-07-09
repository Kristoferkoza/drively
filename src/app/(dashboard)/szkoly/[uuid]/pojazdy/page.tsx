import { getLicenseCategories } from '@/lib/category/api';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { VehiclesAreaShell } from './components/VehiclesAreaShell';
import { VehiclesList } from './components/VehiclesList';
import { getSchoolVehicles } from './lib/api';

export const metadata = privatePageMetadata(
    'Pojazdy szkoły',
    'Zarządzaj flotą pojazdów szkoleniowych, ich dostępnością i stanem obsługi.',
);
const VehiclesPage = async ({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) => {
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
};

export default VehiclesPage;
