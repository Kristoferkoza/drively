import { ProfilePersonalTab } from './components/ProfilePersonalTab';
import { getUserProfileAction, saveUserProfileAction } from './lib/actions';

export default async function ProfilePersonalPage() {
    const profile = await getUserProfileAction();
    if (!profile) throw new Error('/profil/dane USER PROFILE');

    return (
        <ProfilePersonalTab
            initialProfile={profile}
            onSave={saveUserProfileAction}
        />
    );
}
