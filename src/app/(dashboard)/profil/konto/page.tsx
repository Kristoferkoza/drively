import { ProfileAccountTab } from './components/ProfileAccountTab';
import { getUserAccountAction } from './lib/actions';

export default async function ProfileAccountPage() {
    const account = await getUserAccountAction();
    if (!account) throw new Error('/profil/konto USER ACCOUNT');

    return <ProfileAccountTab initialAccount={account} />;
}
