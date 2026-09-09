import { BRAND_NAME } from '@/lib/brand';
import { authPageMetadata } from '@/lib/seo/metadata';

import { AuthScreen } from '../../../components/AuthScreen';
import { AuthTopBar } from '../../../components/AuthTopBar';
import { ResetPasswordForm } from '../../../reset-hasla/[uid]/[token]/components/ResetPasswordForm';

interface SchoolInvitationPageProps {
    params: Promise<{
        uid: string;
        token: string;
    }>;
}

export const metadata = authPageMetadata(
    'Ustaw hasło do swojego konta',
    `Twoja szkoła jazdy założyła Ci konto w ${BRAND_NAME}. Ustaw hasło, żeby z niego korzystać.`,
);

// The same three fields as a password reset, told with different words. The
// endpoint differs too, because accepting an invitation also verifies the address.
const SchoolInvitationPage = async ({ params }: SchoolInvitationPageProps) => {
    const { uid, token } = await params;

    return (
        <AuthScreen>
            <AuthTopBar />

            <ResetPasswordForm uid={uid} token={token} variant="invitation" />
        </AuthScreen>
    );
};

export default SchoolInvitationPage;
