import { createNextPathHref, sanitizeNextPath } from '@/lib/auth/next-path';
import { getRememberedNextPath } from '@/lib/auth/remembered-next-path';
import { BRAND_NAME } from '@/lib/brand';
import { FunnelStep } from '@/lib/funnel/FunnelStep';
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
        ? createNextPathHref('/logowanie', nextPath)
        : '/logowanie';

    return (
        <AuthScreen>
            {/*
             * ACCOUNT_CREATED has been in the event vocabulary since
             * L26-FUNNEL-01 and nothing ever sent it, so the funnel could watch
             * a visit reach an offer and never see it end in an account.
             *
             * It is recorded here rather than in the wizard because the happy
             * path never reaches the client: the action redirects on the server
             * (rejestracja/lib/service.ts), so the component unmounts without
             * ever rendering a success. This page is what a completed
             * registration actually lands on.
             *
             * The session token joins this step to the rest of the visit and
             * identifies nobody, which is the only way this table is allowed to
             * answer the question (backend models/funnel.py).
             */}
            <FunnelStep event="ACCOUNT_CREATED" stepKey="registered" />

            <AuthTopBar loginHref={loginHref} />

            <CheckEmailCard initialEmail={email ?? ''} nextPath={nextPath} />
        </AuthScreen>
    );
};

export default CheckEmailPage;
