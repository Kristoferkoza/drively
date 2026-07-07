import Link from 'next/link';

import { ArrowLeft } from 'lucide-react';

import { LogoLink } from '@/components/LogoLink';
import { Button } from '@/components/ui/button';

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
export default async function ConfirmEmailPage({
    params,
}: ConfirmEmailPageProps) {
    const { uid, token } = await params;

    return (
        <div className="flex min-h-full flex-col justify-center px-6 py-12 lg:px-12 xl:px-20">
            <div className="mx-auto w-full max-w-md space-y-8">
                <div className="flex w-full items-center justify-between">
                    <LogoLink />

                    <Button variant="link" asChild>
                        <Link href="/logowanie">
                            <ArrowLeft
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Powrót do logowania
                        </Link>
                    </Button>
                </div>

                <ConfirmEmailCard uid={uid} token={token} />
            </div>
        </div>
    );
}
