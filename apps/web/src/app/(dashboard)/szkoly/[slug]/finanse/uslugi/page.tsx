import { getLicenseCategories } from '@/lib/category/api';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { FinancesAreaShell } from '../components/FinancesAreaShell';
import { ServiceDialog } from './components/ServiceDialog';
import { ServicesList } from './components/ServicesList';
import { getSchoolServices } from './lib/api';

export const metadata = privatePageMetadata(
    'Usługi szkoły',
    'Zarządzaj dodatkowymi usługami i opcjami, które kursanci mogą dokupić do kursu.',
);
const ServicesPage = async ({
    params,
}: {
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['pricing:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    const [services, categories] = await Promise.all([
        getSchoolServices(slug),
        getLicenseCategories(),
    ]);

    return (
        <FinancesAreaShell
            schoolSlug={slug}
            policy={toSchoolPolicy(access.schoolDetails)}
        >
            <div className="space-y-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                        <h2 className="font-heading text-xl font-bold tracking-tight">
                            Usługi dodatkowe
                        </h2>
                        <p className="text-muted-foreground text-sm">
                            Zarządzaj katalogiem usług kupowanych osobno albo
                            jako dodatki do kursu.
                        </p>
                    </div>

                    {access.canManagePricing && (
                        <ServiceDialog
                            schoolSlug={slug}
                            categories={categories}
                        />
                    )}
                </div>

                <ServicesList
                    schoolSlug={slug}
                    services={services}
                    canManagePricing={access.canManagePricing}
                    categories={categories}
                />
            </div>
        </FinancesAreaShell>
    );
};

export default ServicesPage;
