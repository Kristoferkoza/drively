import { BRAND_NAME } from '@/lib/brand';
import { authPageMetadata } from '@/lib/seo/metadata';
import { authApiPaths } from '@/server/api-paths/auth';

import { AuthScreen } from '../../../components/AuthScreen';
import { AuthTopBar } from '../../../components/AuthTopBar';
import { ResetPasswordForm } from '../../../reset-hasla/[uid]/[token]/components/ResetPasswordForm';
import { getSetPasswordLinkRejection } from '../../../reset-hasla/lib/link-check';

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
    const rejection = await getSetPasswordLinkRejection(
        authApiPaths.invitationCheck.format(),
        { uid, token },
    );

    return (
        <AuthScreen>
            <AuthTopBar />

            <ResetPasswordForm
                uid={uid}
                token={token}
                variant="invitation"
                rejection={rejection}
            />
        </AuthScreen>
    );
};

export default SchoolInvitationPage;
