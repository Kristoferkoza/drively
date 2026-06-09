import { redirect } from 'next/navigation';

import { ProfilePaymentsTab } from './components/ProfilePaymentsTab';
import { getProfilePaymentsAction } from './lib/actions';

export default async function ProfilePaymentsPage() {
    const payments = await getProfilePaymentsAction().catch(() => null);
    if (!payments) redirect('/logowanie');

    return <ProfilePaymentsTab payments={payments} />;
}
