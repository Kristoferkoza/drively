import { redirect } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { getUserProfileAction } from '../dane/lib/actions';
import { ProfileAvatarTab } from './components/ProfileAvatarTab';
import { deleteUserAvatarAction, uploadUserAvatarAction } from './lib/actions';

export const metadata = privatePageMetadata(
    'Zdjęcie profilowe',
    'Zaktualizuj zdjęcie profilowe widoczne w Twoim koncie Drivingo.',
);
const ProfileAvatarPage = async () => {
    const profile = await getUserProfileAction();
    if (!profile) redirect('/logowanie');

    return (
        <ProfileAvatarTab
            initialProfile={profile}
            onAvatarUpload={uploadUserAvatarAction}
            onAvatarDelete={deleteUserAvatarAction}
        />
    );
};

export default ProfileAvatarPage;
