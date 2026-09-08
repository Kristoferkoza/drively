import { getLicenseCategories } from '@/lib/category/api';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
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
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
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
            <VehicleAvailabilityPanel vehicles={vehicles} />
        </VehiclesAreaShell>
    );
};

export default VehicleAvailabilityPage;
