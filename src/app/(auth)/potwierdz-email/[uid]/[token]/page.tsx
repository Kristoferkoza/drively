import type { Metadata } from 'next';
import Link from 'next/link';

import { ArrowLeft } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { LogoLink } from '@/components/LogoLink';
import { Button } from '@/components/ui/button';

import { ConfirmEmailCard } from './components/ConfirmEmailCard';

interface ConfirmEmailPageProps {
    params: Promise<{
        uid: string;
        token: string;
    }>;
}

export const metadata: Metadata = {
    title: 'Potwierdzenie adresu e-mail',
    description: 'Potwierdź adres e-mail konta Drivingo',
};

export default async function ConfirmEmailPage({
    params,
}: ConfirmEmailPageProps) {
    const t = await getTranslations('auth.confirmEmail');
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
                            {t('backToLogin')}
                        </Link>
                    </Button>
                </div>

                <ConfirmEmailCard uid={uid} token={token} />
            </div>
        </div>
    );
}
