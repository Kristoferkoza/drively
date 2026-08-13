import { createNextPathHref } from '@/lib/auth/next-path';
import { getRememberedNextPath } from '@/lib/auth/remembered-next-path';
import { authPageMetadata } from '@/lib/seo/metadata';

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
    'Kończymy potwierdzanie adresu e-mail i przygotowujemy Twoje konto Drively.',
);
const ConfirmEmailPage = async ({ params }: ConfirmEmailPageProps) => {
    const { uid, token } = await params;
    const nextPath = await getRememberedNextPath();
    const loginHref = nextPath
        ? createNextPathHref('/logowanie', nextPath)
        : '/logowanie';

    return (
        <div className="flex min-h-full flex-col justify-center px-6 py-12 lg:px-12 xl:px-20">
            <div className="mx-auto w-full max-w-md space-y-8">
                <AuthTopBar loginHref={loginHref} />

                <ConfirmEmailCard uid={uid} token={token} nextPath={nextPath} />
            </div>
        </div>
    );
};

export default ConfirmEmailPage;
