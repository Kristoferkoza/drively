import { ProfilePreferencesTab } from './components/ProfilePreferencesTab';
import { getNotificationPreferencesAction } from './lib/actions';
import { defaultNotificationPreferences } from './lib/constants';

export default async function ProfilePreferencesPage() {
    const data =
        (await getNotificationPreferencesAction()) ??
        defaultNotificationPreferences;

    return <ProfilePreferencesTab initialData={data} />;
}
