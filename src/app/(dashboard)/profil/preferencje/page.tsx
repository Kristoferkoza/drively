import { ProfilePreferencesTab } from './components/ProfilePreferencesTab';
import { getNotificationPreferencesMock } from './lib/mock-api';

export default async function ProfilePreferencesPage() {
    const data = await getNotificationPreferencesMock();
    return <ProfilePreferencesTab initialData={data} />;
}
