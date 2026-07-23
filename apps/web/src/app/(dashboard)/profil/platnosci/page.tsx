import { privatePageMetadata } from '@/lib/seo/metadata';

import { ProfilePaymentsTab } from './components/ProfilePaymentsTab';
import { getProfilePaymentsAction } from './lib/actions';

export const metadata = privatePageMetadata(
    'Płatności profilu',
    'Przeglądaj subskrypcje, płatności, uprawnienia i kody promocyjne przypisane do konta.',
);
const ProfilePaymentsPage = async () => {
    // Każde z czterech wywołań ma fallback [] na 401/403/404, więc akcja nie
    // zwraca null z powodu sesji — a (dashboard)/layout autoryzuje wejście tutaj.
    // Błąd, który tu przecieka, to awaria usługi płatności (5xx/sieć); niech
    // trafi do error boundary z retry, nie wylogowuje zalogowanego użytkownika.
    const payments = await getProfilePaymentsAction();

    return <ProfilePaymentsTab payments={payments} />;
};

export default ProfilePaymentsPage;
