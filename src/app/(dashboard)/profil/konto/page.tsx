import { redirect } from 'next/navigation';

import { ProfileAccountTab } from './components/ProfileAccountTab';
import { getUserAccountAction } from './lib/actions';

export default async function ProfileAccountPage() {
    const account = await getUserAccountAction();
    if (!account) redirect('/logowanie');

    return <ProfileAccountTab initialAccount={account} />;
}
