import { UserIcon } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { SchoolSettingsTabs } from './SchoolSettingsTabs';

export default async function SchoolSettingsLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['schoolSettingsView'],
    });

    return (
        <div className='space-y-6'>
            <DashboardHeader
                title="Mój profil"
                description="Zarządzaj swoimi danymi i ustawieniami konta"
                icon={UserIcon}
                iconColor='gray'
                backLinkHref={`/szkoly/${uuid}`}
                backLinkText="Wróć do strony głównej"
            />

            <SchoolSettingsTabs>{children}</SchoolSettingsTabs>
        </div>
    );
}
