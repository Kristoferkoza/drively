import Link from 'next/link';

import { ArrowLeft } from 'lucide-react';

import { LogoLink } from '@/components/LogoLink';
import { Button } from '@/components/ui/button';

import { createNextPathHref, sanitizeNextPath } from '@/lib/auth/next-path';
import { getRememberedNextPath } from '@/lib/auth/remembered-next-path';
import { authPageMetadata } from '@/lib/seo/metadata';

import { CheckEmailCard } from './components/CheckEmailCard';

interface CheckEmailPageProps {
    searchParams: Promise<{
        email?: string;
        next?: string;
    }>;
}

export const metadata = authPageMetadata(
    'Sprawdź e-mail',
    'Potwierdź adres e-mail, aby bezpiecznie korzystać ze swojego konta Drivingo.',
);
const CheckEmailPage = async ({
    searchParams,
}: CheckEmailPageProps) => {
    const { email, next } = await searchParams;
    const nextPath = sanitizeNextPath(next) ?? (await getRememberedNextPath());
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

                <CheckEmailCard
                    initialEmail={email ?? ''}
                    nextPath={nextPath}
                />
            </div>
        </div>
    );
};

export default CheckEmailPage;
