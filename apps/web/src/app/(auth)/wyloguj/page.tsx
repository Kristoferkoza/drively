import { authPageMetadata } from '@/lib/seo/metadata';

import { LogoutClientPage } from './LogoutClientPage';

export const metadata = authPageMetadata(
    'Wylogowywanie',
    'Wylogowujemy Cię i przekierowujemy do logowania.',
);

const LogoutPage = () => {
    return <LogoutClientPage />;
};

export default LogoutPage;
