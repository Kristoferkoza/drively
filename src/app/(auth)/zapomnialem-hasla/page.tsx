import { authPageMetadata } from '@/lib/seo/metadata';

import { ForgotPasswordClientPage } from './ForgotPasswordClientPage';

export const metadata = authPageMetadata(
    'Reset hasła',
    'Poproś o link do resetowania hasła i odzyskaj dostęp do swojego konta Drivingo.',
);

const ForgotPasswordPage = () => {
    return <ForgotPasswordClientPage />;
};

export default ForgotPasswordPage;
