import type { Metadata } from 'next';

import { Send } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getLicenseCategoryShortOptions } from '@/lib/category';
import { getLicenseCategories } from '@/lib/category/api';
import { driverZoneRoutes } from '@/lib/routes';

import { EducationalMaterialSubmissionForm } from '../../components/EducationalMaterialSubmissionForm';
import { DriverZoneModerationInfo } from '../../components/DriverZoneModerationInfo';
import { getDriverZonePostFilterOptions } from '../../lib/api';

export const metadata: Metadata = {
    title: 'Zgłoś materiał edukacyjny - Strefa kierowcy',
};

export default async function DriverZoneEducationalMaterialSubmissionPage() {
    const [categories, filterOptions] = await Promise.all([
        getLicenseCategories(),
        getDriverZonePostFilterOptions('EDUCATIONAL_MATERIAL'),
    ]);

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Send}
                title="Zgłoś materiał edukacyjny"
                description="Prześlij materiał do Strefy kierowcy. Po weryfikacji przez administrację może pojawić się na liście materiałów."
                iconColor="green"
                backLinkHref={driverZoneRoutes.educationalMaterials.format()}
                backLinkText="Wróć do materiałów edukacyjnych"
            />

            <DriverZoneModerationInfo />

            <EducationalMaterialSubmissionForm
                licenseCategoryOptions={getLicenseCategoryShortOptions(
                    categories,
                )}
                tagOptions={filterOptions.tags}
            />
        </div>
    );
}
