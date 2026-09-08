import { getLicenseCategories } from '@/lib/category/api';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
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
            <VehicleServicePanel vehicles={vehicles} />
        </VehiclesAreaShell>
    );
};

export default VehicleServicePage;
