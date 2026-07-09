import { redirect } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { ProfilePersonalTab } from './components/ProfilePersonalTab';
import { getUserProfileAction, saveUserProfileAction } from './lib/actions';

export const metadata = privatePageMetadata(
    'Dane osobowe',
    'Aktualizuj podstawowe dane profilu używane w kursach i komunikacji ze szkołą jazdy.',
);
const ProfilePersonalPage = async () => {
    const profile = await getUserProfileAction();
    if (!profile) redirect('/logowanie');

    return (
        <ProfilePersonalTab
            initialProfile={profile}
            onSave={saveUserProfileAction}
        />
    );
};

export default ProfilePersonalPage;
