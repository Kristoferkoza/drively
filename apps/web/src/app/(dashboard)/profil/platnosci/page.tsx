import { privatePageMetadata } from '@/lib/seo/metadata';

import { ProfilePaymentsTab } from './components/ProfilePaymentsTab';
import { getProfilePaymentsAction } from './lib/actions';

export const metadata = privatePageMetadata(
    'Płatności profilu',
    'Przeglądaj subskrypcje, płatności, uprawnienia i kody promocyjne przypisane do konta.',
);
const ProfilePaymentsPage = async () => {
    // Each of the four calls falls back to [] on 401/403/404, so the action
    // never returns null because of the session (the (dashboard)/layout
    // already authorizes entry here). An error that leaks through here is a
    // payments-service failure (5xx/network); let it reach the error boundary
    // with retry instead of logging out an already authenticated user.
    const payments = await getProfilePaymentsAction();

    return <ProfilePaymentsTab payments={payments} />;
};

export default ProfilePaymentsPage;
