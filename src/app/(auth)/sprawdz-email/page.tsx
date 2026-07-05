import type { Metadata } from 'next';
import Link from 'next/link';

import { ArrowLeft } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { LogoLink } from '@/components/LogoLink';
import { Button } from '@/components/ui/button';

import { CheckEmailCard } from './components/CheckEmailCard';

interface CheckEmailPageProps {
    searchParams: Promise<{
        email?: string;
    }>;
}

export const metadata: Metadata = {
    title: 'Potwierdź adres e-mail',
    description: 'Potwierdź adres e-mail, aby aktywować konto Drivingo',
};

export default async function CheckEmailPage({
    searchParams,
}: CheckEmailPageProps) {
    const t = await getTranslations('auth.checkEmail');
    const { email } = await searchParams;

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

                <CheckEmailCard initialEmail={email ?? ''} />
            </div>
        </div>
    );
}
