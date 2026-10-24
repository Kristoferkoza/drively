import { DashboardHeader } from '@/components/DashboardHeader';

import { isModuleEnabled } from '@/lib/feature-flags';

import { ProfileTabs } from './ProfileTabs';

const ProfileLayout = ({ children }: { children: React.ReactNode }) => {
    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Mój profil"
                description={
                    isModuleEnabled('marketplace')
                        ? 'Dane osobowe, zabezpieczenia, powiadomienia i płatności.'
                        : 'Dane osobowe, zabezpieczenia, powiadomienia i dostęp do teorii.'
                }
            />

            <ProfileTabs>{children}</ProfileTabs>
        </div>
    );
};

export default ProfileLayout;
