import { getLicenseCategories } from '@/lib/category/api';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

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
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const [access, vehicles, categories] = await Promise.all([
        getSchoolAccessOrNotFound(slug, {
            requireCapabilitiesAny: ['vehicles:view'],
        }),
        getSchoolVehicles(slug),
        getLicenseCategories(),
    ]);

    return (
        <VehiclesAreaShell
            schoolSlug={slug}
            policy={toSchoolPolicy(access.schoolDetails)}
            categories={categories}
            canManageVehicles={access.canManageVehicles}
        >
            <VehiclesList
                schoolSlug={slug}
                vehicles={vehicles}
                canManageVehicles={access.canManageVehicles}
                categories={categories}
            />
        </VehiclesAreaShell>
    );
};

export default VehiclesPage;
