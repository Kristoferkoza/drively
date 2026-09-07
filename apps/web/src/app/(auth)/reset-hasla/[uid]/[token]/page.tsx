import { BRAND_NAME } from '@/lib/brand';
import { authPageMetadata } from '@/lib/seo/metadata';

import { AuthScreen } from '../../../components/AuthScreen';
import { AuthTopBar } from '../../../components/AuthTopBar';
import { ResetPasswordForm } from './components/ResetPasswordForm';

interface ResetPasswordPageProps {
    params: Promise<{
        uid: string;
        token: string;
    }>;
}

export const metadata = authPageMetadata(
    'Ustaw nowe hasło',
    `Ustaw nowe hasło i odzyskaj dostęp do swojego konta ${BRAND_NAME}.`,
);
const ResetPasswordPage = async ({ params }: ResetPasswordPageProps) => {
    const { uid, token } = await params;

    return (
        <AuthScreen>
            <AuthTopBar />

            <ResetPasswordForm uid={uid} token={token} />
        </AuthScreen>
    );
};

export default ResetPasswordPage;
