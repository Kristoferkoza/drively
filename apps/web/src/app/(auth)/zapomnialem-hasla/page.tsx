import { authPageMetadata } from '@/lib/seo/metadata';

import { ForgotPasswordClientPage } from './ForgotPasswordClientPage';

export const metadata = authPageMetadata(
    'Resetuj hasło',
    'Poproś o link do resetowania hasła i odzyskaj dostęp do swojego konta Drively.',
);

const ForgotPasswordPage = () => {
    return <ForgotPasswordClientPage />;
};

export default ForgotPasswordPage;
