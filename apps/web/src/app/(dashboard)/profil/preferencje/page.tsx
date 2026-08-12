import { privatePageMetadata } from '@/lib/seo/metadata';

import { ProfilePreferencesTab } from './components/ProfilePreferencesTab';
import { getNotificationPreferencesAction } from './lib/actions';

export const metadata = privatePageMetadata(
    'Preferencje profilu',
    'Dostosuj powiadomienia, kanały kontaktu i ustawienia wygody korzystania z platformy.',
);
const ProfilePreferencesPage = async () => {
    // No default-on-failure fallback: substituting defaults for a failed fetch
    // lets a later save overwrite the user's real consent (see the action).
    const data = await getNotificationPreferencesAction();

    return <ProfilePreferencesTab initialData={data} />;
};

export default ProfilePreferencesPage;
