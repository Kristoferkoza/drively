import { Settings } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { SchoolSettingsTabs } from './SchoolSettingsTabs';
import { getSchoolSettingsTabOptions } from './lib/constants';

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
    const tabOptions = getSchoolSettingsTabOptions(access.permissions);

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Ustawienia szkoły"
                description="Zarządzaj danymi, organizacją i preferencjami szkoły"
                icon={Settings}
                iconColor="gray"
                backLinkHref={`/szkoly/${uuid}`}
                backLinkText="Wróć do strony głównej"
            />

            <SchoolSettingsTabs options={tabOptions}>
                {children}
            </SchoolSettingsTabs>
        </div>
    );
}
