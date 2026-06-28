import { redirect } from 'next/navigation';

import { ProfilePersonalTab } from './components/ProfilePersonalTab';
import {
    deleteUserAvatarAction,
    getUserProfileAction,
    saveUserProfileAction,
    uploadUserAvatarAction,
} from './lib/actions';

export default async function ProfilePersonalPage() {
    const profile = await getUserProfileAction();
    if (!profile) redirect('/logowanie');

    return (
        <ProfilePersonalTab
            initialProfile={profile}
            onSave={saveUserProfileAction}
            onAvatarUpload={uploadUserAvatarAction}
            onAvatarDelete={deleteUserAvatarAction}
        />
    );
}
