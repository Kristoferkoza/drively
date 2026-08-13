import { createNextPathHref, sanitizeNextPath } from '@/lib/auth/next-path';
import { getRememberedNextPath } from '@/lib/auth/remembered-next-path';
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
    'Potwierdź adres e-mail, aby bezpiecznie korzystać ze swojego konta Drively.',
);
const CheckEmailPage = async ({ searchParams }: CheckEmailPageProps) => {
    const { email, next } = await searchParams;
    const nextPath = sanitizeNextPath(next) ?? (await getRememberedNextPath());
    const loginHref = nextPath
        ? createNextPathHref('/logowanie', nextPath)
        : '/logowanie';

    return (
        <AuthScreen>
            <AuthTopBar loginHref={loginHref} />

            <CheckEmailCard initialEmail={email ?? ''} nextPath={nextPath} />
        </AuthScreen>
    );
};

export default CheckEmailPage;
