import { redirect } from 'next/navigation';

import { getUserProfileAction } from '../dane/lib/actions';
import { ProfileAvatarTab } from './components/ProfileAvatarTab';
import { deleteUserAvatarAction, uploadUserAvatarAction } from './lib/actions';

export default async function ProfileAvatarPage() {
    const profile = await getUserProfileAction();
    if (!profile) redirect('/logowanie');

    return (
        <ProfileAvatarTab
            initialProfile={profile}
            onAvatarUpload={uploadUserAvatarAction}
            onAvatarDelete={deleteUserAvatarAction}
        />
    );
}
