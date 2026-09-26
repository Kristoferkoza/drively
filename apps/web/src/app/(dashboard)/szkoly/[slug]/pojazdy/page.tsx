import { getLicenseCategories } from '@/lib/category/api';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import { getSchoolAccessOrForbidden, isSchoolAreaDenied } from '../lib/access';
import { SchoolAreaForbidden } from '../shared/components/SchoolAreaForbidden';
import { VehiclesAreaShell } from './components/VehiclesAreaShell';
import { VehiclesList } from './components/VehiclesList';
import { getSchoolVehicles } from './lib/api';
import { getOpenVehicleUuid } from './lib/searchParams';

export const metadata = privatePageMetadata(
    'Pojazdy szkoły',
    'Zarządzaj flotą pojazdów szkoleniowych, ich dostępnością i stanem obsługi.',
);
const VehiclesPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ slug: string }>;
    searchParams: Promise<{ pojazd?: string | string[] }>;
}) => {
    const [{ slug }, { pojazd }] = await Promise.all([params, searchParams]);
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['vehicles:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    const [vehicles, categories] = await Promise.all([
        getSchoolVehicles(slug),
        getLicenseCategories(),
    ]);

    return (
        <VehiclesAreaShell
            schoolSlug={slug}
            policy={toSchoolPolicy(access.schoolDetails)}
            categories={categories}
            branchChoices={access.schoolDetails.branchChoices}
            canManageVehicles={access.canManageVehicles}
        >
            <VehiclesList
                schoolSlug={slug}
                vehicles={vehicles}
                canManageVehicles={access.canManageVehicles}
                categories={categories}
                branchChoices={access.schoolDetails.branchChoices}
                openVehicleUuid={getOpenVehicleUuid(pojazd, vehicles)}
            />
        </VehiclesAreaShell>
    );
};

export default VehiclesPage;
