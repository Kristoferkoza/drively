import { Settings } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { SchoolSettingsTabs } from './SchoolSettingsTabs';
import { getSchoolSettingsTabValues } from './lib/constants';

export default async function SchoolSettingsLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const access = await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['schoolSettingsView', 'schoolAvailabilityManage'],
    });
    const tabValues = getSchoolSettingsTabValues(access.permissions);

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Ustawienia szkoły"
                description="Zarządzaj danymi, organizacją i preferencjami szkoły"
                icon={Settings}
                iconColor="gray"
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolUuid: uuid,
                })}
                backLinkText="Wróć do strony głównej"
            />

            <SchoolSettingsTabs tabValues={tabValues}>
                {children}
            </SchoolSettingsTabs>
        </div>
    );
}
