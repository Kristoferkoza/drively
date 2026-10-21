import { DashboardHeader } from '@/components/DashboardHeader';

import { ProfileTabs } from './ProfileTabs';

const ProfileLayout = ({ children }: { children: React.ReactNode }) => {
    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Mój profil"
                description="Dane osobowe, zabezpieczenia, powiadomienia i płatności."
            />

            <ProfileTabs>{children}</ProfileTabs>
        </div>
    );
};

export default ProfileLayout;
