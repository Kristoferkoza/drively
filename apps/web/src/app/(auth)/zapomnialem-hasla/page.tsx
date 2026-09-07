import { BRAND_NAME } from '@/lib/brand';
import { authPageMetadata } from '@/lib/seo/metadata';

import { ForgotPasswordClientPage } from './ForgotPasswordClientPage';

export const metadata = authPageMetadata(
    'Resetuj hasło',
    `Poproś o link do resetowania hasła i odzyskaj dostęp do swojego konta ${BRAND_NAME}.`,
);

const ForgotPasswordPage = () => {
    return <ForgotPasswordClientPage />;
};

export default ForgotPasswordPage;
