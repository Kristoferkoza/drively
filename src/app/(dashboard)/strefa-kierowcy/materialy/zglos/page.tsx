import type { Metadata } from 'next';

import { Send } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getLicenseCategoryShortOptions } from '@/lib/category';
import { getLicenseCategories } from '@/lib/category/api';
import { driverZoneRoutes } from '@/lib/routes';

import { DriverZoneModerationInfo } from '../../components/DriverZoneModerationInfo';
import { EducationalMaterialSubmissionForm } from '../../components/EducationalMaterialSubmissionForm';
import {
    getDriverZonePostFilterOptions,
    getDriverZoneSubmissionLimits,
} from '../../lib/api';

export const metadata: Metadata = {
    title: 'Zgłoś materiał edukacyjny - Strefa kierowcy',
};

const DriverZoneEducationalMaterialSubmissionPage = async () => {
    const [categories, filterOptions, submissionLimits] = await Promise.all([
        getLicenseCategories(),
        getDriverZonePostFilterOptions('EDUCATIONAL_MATERIAL'),
        getDriverZoneSubmissionLimits(),
    ]);
    const submissionLimit = submissionLimits.find(
        (item) => item.kind === 'EDUCATIONAL_MATERIAL',
    );

    if (!submissionLimit) {
        throw new Error('Nie udało się pobrać limitów zgłoszeń.');
    }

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
                submissionLimit={submissionLimit}
                tagOptions={filterOptions.tags}
            />
        </div>
    );
};

export default DriverZoneEducationalMaterialSubmissionPage;
