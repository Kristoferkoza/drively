import { redirect } from 'next/navigation';

import { CandidateProfileSummary } from '@/components/candidate-profile';

import { getMyCandidateProfiles } from '@/lib/candidate-profile/api';
import { authRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { getDashboardNavState } from '../../lib/api';
import { ProfilePersonalTab } from './components/ProfilePersonalTab';
import { getUserProfileAction } from './lib/actions';

export const metadata = privatePageMetadata(
    'Dane osobowe',
    'Aktualizuj podstawowe dane profilu używane w kursach i komunikacji ze szkołą jazdy.',
);
const ProfilePersonalPage = async () => {
    const [profile, candidateProfiles, navState] = await Promise.all([
        getUserProfileAction(),
        getMyCandidateProfiles(),
        getDashboardNavState(),
    ]);

    if (!profile) redirect(authRoutes.login.format());

    return (
        <div className="space-y-6">
            <ProfilePersonalTab initialProfile={profile} />

            {/* PKK instructions mean nothing to staff; a profile someone already has is never hidden. */}
            {(navState.hasEnrollments || candidateProfiles.length > 0) && (
                <CandidateProfileSummary profiles={candidateProfiles} />
            )}
        </div>
    );
};

export default ProfilePersonalPage;
