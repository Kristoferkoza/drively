import { getLicenseCategories } from '@/lib/category/api';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrNotFound } from '../../../lib/access';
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
    params: Promise<{ uuid: string }>;
}) => {
    const { uuid } = await params;
    const [access, services, categories] = await Promise.all([
        getSchoolAccessOrNotFound(uuid, {
            requireCapabilitiesAny: ['pricing:view'],
        }),
        getSchoolServices(uuid),
        getLicenseCategories(),
    ]);

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                    <h3 className="text-xl font-bold">Usługi dodatkowe</h3>
                    <p className="text-muted-foreground text-sm">
                        Zarządzaj katalogiem usług kupowanych osobno albo jako
                        dodatki do kursu.
                    </p>
                </div>

                {access.canManagePricing && (
                    <ServiceDialog schoolUuid={uuid} categories={categories} />
                )}
            </div>

            <ServicesList
                schoolUuid={uuid}
                services={services}
                canManagePricing={access.canManagePricing}
                categories={categories}
            />
        </div>
    );
};

export default ServicesPage;
