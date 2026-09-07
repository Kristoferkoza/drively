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

/**
 * PANEL-03: where a school's invitation lands.
 *
 * The same form as a password reset, because it is the same three fields and
 * the same rules, told with different words: this reader never had a password
 * here and did not ask for an account. The endpoint behind the button differs
 * too, since accepting an invitation also verifies the address, which is what
 * a reset deliberately never does.
 */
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
