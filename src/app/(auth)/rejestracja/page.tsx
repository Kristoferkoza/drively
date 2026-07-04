import Link from 'next/link';

import { getTranslations } from 'next-intl/server';

import { LogoLink } from '@/components/LogoLink';

import { RegisterWizard } from './components/RegisterWizard';

export default async function RegistrationPage() {
    const t = await getTranslations('auth.register');

    return (
        <div className="flex flex-col gap-8 p-6 sm:p-10 lg:py-12">
            <div className="flex items-center justify-between">
                <LogoLink />
                <Link
                    href="/logowanie"
                    className="focus-ring text-muted-foreground hover:text-foreground rounded-sm text-sm transition-colors"
                >
                    {t('haveAccountLink')}
                </Link>
            </div>

            <div className="mx-auto w-full max-w-md">
                <div className="mb-6 space-y-1">
                    <h1 className="text-3xl font-bold">{t('title')}</h1>
                    <p className="text-muted-foreground text-sm">
                        {t('subtitle')}
                    </p>
                </div>
                <RegisterWizard />
            </div>
        </div>
    );
}
