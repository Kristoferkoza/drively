import type { Metadata } from 'next';
import Link from 'next/link';

import { ArrowLeft } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { LogoLink } from '@/components/LogoLink';
import { Button } from '@/components/ui/button';

import { ResetPasswordForm } from './components/ResetPasswordForm';

interface ResetPasswordPageProps {
    params: Promise<{
        uid: string;
        token: string;
    }>;
}

export const metadata: Metadata = {
    title: 'Reset hasła',
    description: 'Ustaw nowe hasło do konta Drivingo',
};

export default async function ResetPasswordPage({
    params,
}: ResetPasswordPageProps) {
    const t = await getTranslations('auth.resetPassword');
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

                <ResetPasswordForm uid={uid} token={token} />
            </div>
        </div>
    );
}
