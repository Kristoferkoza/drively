import { authPageMetadata } from '@/lib/seo/metadata';

import { LogoutClientPage } from './LogoutClientPage';

export const metadata = authPageMetadata(
    'Wylogowywanie',
    'Bezpiecznie kończymy Twoją sesję i przekierowujemy Cię do logowania.',
);

const WylogujPage = () => {
    return <LogoutClientPage />;
};

export default WylogujPage;
