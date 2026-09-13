import { createNextPathHref } from '@/lib/auth/next-path';
import { getRememberedNextPath } from '@/lib/auth/remembered-next-path';
import { BRAND_NAME } from '@/lib/brand';
import { authRoutes } from '@/lib/routes';
import { authPageMetadata } from '@/lib/seo/metadata';

import { AuthScreen } from '../../../components/AuthScreen';
import { AuthTopBar } from '../../../components/AuthTopBar';
import { ConfirmEmailCard } from './components/ConfirmEmailCard';

interface ConfirmEmailPageProps {
    params: Promise<{
        uid: string;
        token: string;
    }>;
}

export const metadata = authPageMetadata(
    'Potwierdzenie e-maila',
    `Kończymy potwierdzanie adresu e-mail i przygotowujemy Twoje konto ${BRAND_NAME}.`,
);
const ConfirmEmailPage = async ({ params }: ConfirmEmailPageProps) => {
    const { uid, token } = await params;
    const nextPath = await getRememberedNextPath();
    const loginHref = nextPath
        ? createNextPathHref(authRoutes.login.format(), nextPath)
        : authRoutes.login.format();

    return (
        <AuthScreen>
            <AuthTopBar loginHref={loginHref} />

            <ConfirmEmailCard uid={uid} token={token} nextPath={nextPath} />
        </AuthScreen>
    );
};

export default ConfirmEmailPage;
