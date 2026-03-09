import { UserIcon } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { SchoolSettingsTabs } from './SchoolSettingsTabs';

export default async function SchoolSettingsLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className='space-y-6'>
            <DashboardHeader
                title="Mój profil"
                description="Zarządzaj swoimi danymi i ustawieniami konta"
                icon={UserIcon}
                iconColor='gray'
            />

            <SchoolSettingsTabs>{children}</SchoolSettingsTabs>
        </div>
    );
}
