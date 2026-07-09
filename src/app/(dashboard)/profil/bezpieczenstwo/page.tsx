import { privatePageMetadata } from '@/lib/seo/metadata';

import { ProfileSecurityTab } from './components/ProfileSecurityTab';
import { getProfileSecurity } from './lib/api';

export const metadata = privatePageMetadata(
    'Bezpieczeństwo profilu',
    'Zmień hasło i sprawdź informacje pomagające chronić dostęp do konta.',
);
const ProfileSecurityPage = async () => {
    const data = await getProfileSecurity();

    return <ProfileSecurityTab data={data} />;
};

export default ProfileSecurityPage;
