import { notFound } from 'next/navigation';

import { getLicenseCategories } from '@/lib/category/api';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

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

    if (!canAccessVehicleTab(access.schoolDetails, 'service')) {
        notFound();
    }

    return (
        <VehiclesAreaShell
            schoolSlug={slug}
            policy={toSchoolPolicy(access.schoolDetails)}
            categories={categories}
            canManageVehicles={access.canManageVehicles}
        >
            <VehicleServicePanel vehicles={vehicles} />
        </VehiclesAreaShell>
    );
};

export default VehicleServicePage;
