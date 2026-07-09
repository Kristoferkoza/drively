import { redirect } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { ProfileAccountTab } from './components/ProfileAccountTab';
import { getUserAccountAction } from './lib/actions';

export const metadata = privatePageMetadata(
    'Konto',
    'Sprawdź status konta, weryfikację adresu e-mail i podstawowe ustawienia profilu.',
);
const ProfileAccountPage = async () => {
    const account = await getUserAccountAction();
    if (!account) redirect('/logowanie');

    return <ProfileAccountTab initialAccount={account} />;
};

export default ProfileAccountPage;
