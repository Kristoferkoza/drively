import { isModuleEnabled } from '@/lib/feature-flags';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { ProfilePaymentsTab } from './components/ProfilePaymentsTab';
import { getProfilePaymentsAction } from './lib/actions';

export const metadata = isModuleEnabled('marketplace')
    ? privatePageMetadata(
          'Płatności profilu',
          'Przeglądaj subskrypcje, płatności, uprawnienia i kody promocyjne przypisane do konta.',
      )
    : privatePageMetadata(
          'Dostęp do teorii',
          'Sprawdź dostęp do nauki teorii, który otworzyła Ci szkoła.',
      );
const ProfilePaymentsPage = async () => {
    // Each call falls back to [] on 401/403/404, so anything reaching here is a
    // payments-service failure and belongs on the error boundary with retry, not
    // in logging out an already authenticated user.
    const payments = await getProfilePaymentsAction();

    return <ProfilePaymentsTab payments={payments} />;
};

export default ProfilePaymentsPage;
