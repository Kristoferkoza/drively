import { notFound } from 'next/navigation';

import { getLicenseCategories } from '@/lib/category/api';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { canAccessVehicleTab } from '../../_shared/lib/schoolAreaNavigation';
import { getSchoolAccessOrNotFound } from '../../lib/access';
import { VehicleAvailabilityPanel } from '../components/VehicleAvailabilityPanel';
import { VehiclesAreaShell } from '../components/VehiclesAreaShell';
import { getSchoolVehicles } from '../lib/api';

export const metadata = privatePageMetadata(
    'Dostępność pojazdów',
    'Planuj dostępność pojazdów szkoleniowych i unikaj konfliktów w grafiku.',
);
const VehicleAvailabilityPage = async ({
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

    if (
        !canAccessVehicleTab(access.schoolDetails.permissions, 'availability')
    ) {
        notFound();
    }

    return (
        <VehiclesAreaShell
            schoolUuid={uuid}
            permissions={access.schoolDetails.permissions}
            categories={categories}
            canManageVehicles={access.canManageVehicles}
        >
            <VehicleAvailabilityPanel vehicles={vehicles} />
        </VehiclesAreaShell>
    );
};

export default VehicleAvailabilityPage;
