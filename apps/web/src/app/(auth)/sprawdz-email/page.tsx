import { createNextPathHref, sanitizeNextPath } from '@/lib/auth/next-path';
import { getRememberedNextPath } from '@/lib/auth/remembered-next-path';
import { BRAND_NAME } from '@/lib/brand';
import { FunnelStep } from '@/lib/funnel/FunnelStep';
import { authRoutes } from '@/lib/routes';
import { authPageMetadata } from '@/lib/seo/metadata';

import { AuthScreen } from '../components/AuthScreen';
import { AuthTopBar } from '../components/AuthTopBar';
import { CheckEmailCard } from './components/CheckEmailCard';

interface CheckEmailPageProps {
    searchParams: Promise<{
        email?: string;
        next?: string;
    }>;
}

export const metadata = authPageMetadata(
    'Sprawdź e-mail',
    `Potwierdź adres e-mail, aby bezpiecznie korzystać ze swojego konta ${BRAND_NAME}.`,
);
const CheckEmailPage = async ({ searchParams }: CheckEmailPageProps) => {
    const { email, next } = await searchParams;
    const nextPath = sanitizeNextPath(next) ?? (await getRememberedNextPath());
    const loginHref = nextPath
        ? createNextPathHref(authRoutes.login.format(), nextPath)
        : authRoutes.login.format();

    return (
        <AuthScreen>
            {/*
             * ACCOUNT_CREATED was in the event vocabulary and nothing ever sent
             * it, so the funnel could watch a visit reach an offer and never
             * see it end in an account. It is recorded here because the happy
             * path never reaches the client: the action redirects on the
             * server, so this page is what a completed registration lands on.
             */}
            <FunnelStep event="ACCOUNT_CREATED" stepKey="registered" />

            <AuthTopBar loginHref={loginHref} />

            <CheckEmailCard initialEmail={email ?? ''} nextPath={nextPath} />
        </AuthScreen>
    );
};

export default CheckEmailPage;
