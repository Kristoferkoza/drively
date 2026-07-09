import type { Metadata } from 'next';

import { Send } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getLicenseCategoryShortOptions } from '@/lib/category';
import { getLicenseCategories } from '@/lib/category/api';
import { driverZoneRoutes } from '@/lib/routes';

import { DriverZoneModerationInfo } from '../../components/DriverZoneModerationInfo';
import { JobOfferSubmissionForm } from '../../components/JobOfferSubmissionForm';
import {
    getDriverZonePostFilterOptions,
    getDriverZoneSubmissionLimits,
} from '../../lib/api';

export const metadata: Metadata = {
    title: 'Zgłoś ofertę pracy - Strefa kierowcy',
};

const DriverZoneJobOfferSubmissionPage = async () => {
    const [categories, filterOptions, submissionLimits] = await Promise.all([
        getLicenseCategories(),
        getDriverZonePostFilterOptions('JOB_OFFER'),
        getDriverZoneSubmissionLimits(),
    ]);
    const submissionLimit = submissionLimits.find(
        (item) => item.kind === 'JOB_OFFER',
    );

    if (!submissionLimit) {
        throw new Error('Nie udało się pobrać limitów zgłoszeń.');
    }

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Send}
                title="Zgłoś ofertę pracy"
                description={
                    'Prześlij ofertę do Strefy kierowcy. Po weryfikacji ' +
                    'przez administrację może pojawić się na liście ofert pracy.'
                }
                iconColor="green"
                backLinkHref={driverZoneRoutes.jobOffers.format()}
                backLinkText="Wróć do ofert pracy"
            />

            <DriverZoneModerationInfo />

            <JobOfferSubmissionForm
                licenseCategoryOptions={getLicenseCategoryShortOptions(
                    categories,
                )}
                submissionLimit={submissionLimit}
                tagOptions={filterOptions.tags}
            />
        </div>
    );
};

export default DriverZoneJobOfferSubmissionPage;
