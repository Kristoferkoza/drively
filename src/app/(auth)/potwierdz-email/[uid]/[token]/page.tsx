import Link from 'next/link';

import { ArrowLeft } from 'lucide-react';

import { LogoLink } from '@/components/LogoLink';
import { Button } from '@/components/ui/button';

import { createNextPathHref } from '@/lib/auth/next-path';
import { getRememberedNextPath } from '@/lib/auth/remembered-next-path';
import { authPageMetadata } from '@/lib/seo/metadata';

import { ConfirmEmailCard } from './components/ConfirmEmailCard';

interface ConfirmEmailPageProps {
    params: Promise<{
        uid: string;
        token: string;
    }>;
}

export const metadata = authPageMetadata(
    'Potwierdzenie e-maila',
    'Kończymy potwierdzanie adresu e-mail i przygotowujemy Twoje konto Drivingo.',
);
const ConfirmEmailPage = async ({
    params,
}: ConfirmEmailPageProps) => {
    const { uid, token } = await params;
    const nextPath = await getRememberedNextPath();
    const loginHref = nextPath
        ? createNextPathHref('/logowanie', nextPath)
        : '/logowanie';

    return (
        <div className="flex min-h-full flex-col justify-center px-6 py-12 lg:px-12 xl:px-20">
            <div className="mx-auto w-full max-w-md space-y-8">
                <div className="flex w-full items-center justify-between">
                    <LogoLink />

                    <Button variant="link" asChild>
                        <Link href={loginHref}>
                            <ArrowLeft
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Powrót do logowania
                        </Link>
                    </Button>
                </div>

                <ConfirmEmailCard uid={uid} token={token} nextPath={nextPath} />
            </div>
        </div>
    );
};

export default ConfirmEmailPage;
