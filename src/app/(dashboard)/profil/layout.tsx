import { UserIcon } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { ProfileTabs } from './ProfileTabs';

const ProfileLayout = async ({
    children,
}: {
    children: React.ReactNode;
}) => {
    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Mój profil"
                description="Zarządzaj swoimi danymi i ustawieniami konta"
                icon={UserIcon}
            />

            <ProfileTabs>{children}</ProfileTabs>
        </div>
    );
};

export default ProfileLayout;
