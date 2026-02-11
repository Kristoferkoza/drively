import { ProfilePersonalTab } from './components/ProfilePersonalTab';
import { saveUserProfileAction, updateAvatarAction } from './lib/actions';
import { getUserProfileMock } from './lib/mock-api';

export default async function ProfilePersonalPage() {
    const profile = await getUserProfileMock();
    if (!profile) throw new Error('/profil/dane USER PROFILE');

    return (
        <ProfilePersonalTab
            initialProfile={profile}
            onAvatarChange={updateAvatarAction}
            onSave={saveUserProfileAction}
        />
    );
}
