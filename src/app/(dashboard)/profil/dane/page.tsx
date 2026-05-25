import { redirect } from 'next/navigation';

import { ProfilePersonalTab } from './components/ProfilePersonalTab';
import { getUserProfileAction, saveUserProfileAction } from './lib/actions';

export default async function ProfilePersonalPage() {
    const profile = await getUserProfileAction();
    if (!profile) redirect('/logowanie');

    return (
        <ProfilePersonalTab
            initialProfile={profile}
            onSave={saveUserProfileAction}
        />
    );
}
