import { redirect } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { ProfilePaymentsTab } from './components/ProfilePaymentsTab';
import { getProfilePaymentsAction } from './lib/actions';

export const metadata = privatePageMetadata(
    'Płatności profilu',
    'Przeglądaj subskrypcje, płatności, uprawnienia i kody promocyjne przypisane do konta.',
);
const ProfilePaymentsPage = async () => {
    const payments = await getProfilePaymentsAction().catch(() => null);
    if (!payments) redirect('/logowanie');

    return <ProfilePaymentsTab payments={payments} />;
};

export default ProfilePaymentsPage;
