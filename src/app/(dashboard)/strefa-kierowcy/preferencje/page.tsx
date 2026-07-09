import type { Metadata } from 'next';

import { SlidersHorizontal } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { getLicenseCategories } from '@/lib/category/api';
import { driverZoneRoutes } from '@/lib/routes';

import {
    getDriverZonePostFilterOptions,
    getDriverZoneUserPreferences,
} from '../lib/api';
import { DriverZonePreferencesForm } from './DriverZonePreferencesForm';

export const metadata: Metadata = {
    title: 'Preferencje - Strefa kierowcy',
};

const DriverZonePreferencesPage = async () => {
    const [preferences, categories, materialOptions, jobOptions] =
        await Promise.all([
            getDriverZoneUserPreferences(),
            getLicenseCategories(),
            getDriverZonePostFilterOptions('EDUCATIONAL_MATERIAL'),
            getDriverZonePostFilterOptions('JOB_OFFER'),
        ]);

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={SlidersHorizontal}
                title="Preferencje Strefy kierowcy"
                description={
                    'Wybierz kategorie, etap kursu i tematy, które mają być podstawą ' +
                    'przyszłych rekomendacji materiałów, zmian prawnych i ofert pracy.'
                }
                iconColor="green"
                backLinkHref={driverZoneRoutes.hub.format()}
                backLinkText="Wróć do Strefy kierowcy"
            />

            <Card>
                <CardHeader>
                    <CardTitle>Moje ustawienia</CardTitle>
                </CardHeader>
                <CardContent>
                    <DriverZonePreferencesForm
                        categories={categories}
                        courseStageOptions={materialOptions.courseStages}
                        jobOfferTypeOptions={jobOptions.jobOfferTypes}
                        learningCategoryOptions={
                            materialOptions.learningCategories
                        }
                        preferences={preferences}
                    />
                </CardContent>
            </Card>
        </div>
    );
};

export default DriverZonePreferencesPage;
