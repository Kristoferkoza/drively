import { notFound } from 'next/navigation';

import { getLicenseCategories } from '@/lib/category/api';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { canAccessVehicleTab } from '../../_shared/lib/schoolAreaNavigation';
import { getSchoolAccessOrNotFound } from '../../lib/access';
import { VehicleServicePanel } from '../components/VehicleServicePanel';
import { VehiclesAreaShell } from '../components/VehiclesAreaShell';
import { getSchoolVehicles } from '../lib/api';

export const metadata = privatePageMetadata(
    'Serwis pojazdów',
    'Pilnuj przeglądów, napraw i prac serwisowych pojazdów szkoły jazdy.',
);
const VehicleServicePage = async ({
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

    if (!canAccessVehicleTab(access.schoolDetails.permissions, 'service')) {
        notFound();
    }

    return (
        <VehiclesAreaShell
            schoolUuid={uuid}
            permissions={access.schoolDetails.permissions}
            categories={categories}
            canManageVehicles={access.canManageVehicles}
        >
            <VehicleServicePanel vehicles={vehicles} />
        </VehiclesAreaShell>
    );
};

export default VehicleServicePage;
