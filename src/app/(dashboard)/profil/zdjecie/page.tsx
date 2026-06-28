import { redirect } from 'next/navigation';

import {
    deleteUserAvatarAction,
    getUserProfileAction,
    uploadUserAvatarAction,
} from '../dane/lib/actions';
import { ProfileAvatarTab } from './components/ProfileAvatarTab';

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
