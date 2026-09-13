import { redirect } from 'next/navigation';

import { CandidateProfilesCard } from '@/components/candidate-profile';

import { getMyCandidateProfiles } from '@/lib/candidate-profile/api';
import { getLicenseCategoryCodeOptions } from '@/lib/category';
import { getLicenseCategories } from '@/lib/category/api';
import { authRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { ProfilePersonalTab } from './components/ProfilePersonalTab';
import { getUserProfileAction, saveUserProfileAction } from './lib/actions';

export const metadata = privatePageMetadata(
    'Dane osobowe',
    'Aktualizuj podstawowe dane profilu używane w kursach i komunikacji ze szkołą jazdy.',
);
const ProfilePersonalPage = async () => {
    const [profile, candidateProfiles, categories] = await Promise.all([
        getUserProfileAction(),
        getMyCandidateProfiles(),
        getLicenseCategories(),
    ]);

    if (!profile) redirect(authRoutes.login.format());

    return (
        <div className="space-y-6">
            <ProfilePersonalTab
                initialProfile={profile}
                onSave={saveUserProfileAction}
            />

            {/* A separate card, not extra fields above: the profiles are another
                resource with their own endpoints, so one submit writing both
                would have to explain which half failed. */}
            <CandidateProfilesCard
                profiles={candidateProfiles}
                categoryOptions={getLicenseCategoryCodeOptions(categories)}
            />
        </div>
    );
};

export default ProfilePersonalPage;
