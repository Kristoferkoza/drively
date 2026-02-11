import { ProfileAccountTab } from './components/ProfileAccountTab';
import { getUserAccountMock } from './lib/mock-api';

export default async function ProfileAccountPage() {
    const account = await getUserAccountMock();
    if (!account) throw new Error('/profil/konto USER ACCOUNT');

    return <ProfileAccountTab initialAccount={account} />;
}
