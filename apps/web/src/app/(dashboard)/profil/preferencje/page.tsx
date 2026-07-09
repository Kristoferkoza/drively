import { privatePageMetadata } from '@/lib/seo/metadata';

import { ProfilePreferencesTab } from './components/ProfilePreferencesTab';
import { getNotificationPreferencesAction } from './lib/actions';
import { defaultNotificationPreferences } from './lib/constants';

export const metadata = privatePageMetadata(
    'Preferencje profilu',
    'Dostosuj powiadomienia, kanały kontaktu i ustawienia wygody korzystania z platformy.',
);
const ProfilePreferencesPage = async () => {
    const data =
        (await getNotificationPreferencesAction()) ??
        defaultNotificationPreferences;

    return <ProfilePreferencesTab initialData={data} />;
};

export default ProfilePreferencesPage;
