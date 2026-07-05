import Link from 'next/link';

import { getTranslations } from 'next-intl/server';

import { ErrorBox } from '@/components/ErrorBox';
import { LogoLink } from '@/components/LogoLink';
import { SeparatorWithText } from '@/components/SeparatorWithText';

import { sanitizeNextPath } from '@/lib/auth/next-path';

import { FacebookButton } from './components/FacebookButton';
import { GoogleButton } from './components/GoogleButton';
import { LoginForm } from './components/LoginForm';

type LoginPageProps = {
    searchParams: Promise<{ socialAuthError?: string; next?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
    const t = await getTranslations('auth.login');
    const { socialAuthError, next } = await searchParams;
    const nextPath = sanitizeNextPath(next);

    const socialAuthErrorMessages = new Map([
        ['email_exists', t('socialErrors.emailExists')],
        ['inactive_account', t('socialErrors.inactiveAccount')],
        ['invalid_provider', t('socialErrors.invalidProvider')],
        ['invalid_session', t('socialErrors.sessionExpired')],
        ['invalid_state', t('socialErrors.sessionExpired')],
        ['missing_code', t('socialErrors.missingCode')],
        ['missing_email', t('socialErrors.missingEmail')],
        ['provider_cancelled', t('socialErrors.providerCancelled')],
        ['provider_error', t('socialErrors.providerError')],
        ['provider_not_configured', t('socialErrors.providerNotConfigured')],
    ]);

    const socialAuthErrorMessage = socialAuthError
        ? (socialAuthErrorMessages.get(socialAuthError) ??
          t('socialErrors.default'))
        : null;

    return (
        <div className="flex min-h-full flex-col justify-center space-y-8 p-6 sm:p-10 lg:py-12">
            <div className="flex items-center justify-between">
                <LogoLink />
                <Link
                    href="/"
                    className="focus-ring text-muted-foreground hover:text-foreground rounded-sm text-sm transition-colors"
                >
                    {t('backToHome')}
                </Link>
            </div>
            <div className="mx-auto w-full max-w-md space-y-6">
                <div className="space-y-1 text-center">
                    <h1 className="font-archivo text-3xl font-bold tracking-tight">
                        {t('title')}
                    </h1>
                    <p className="text-muted-foreground">{t('subtitle')}</p>
                </div>

                {socialAuthErrorMessage && (
                    <ErrorBox>{socialAuthErrorMessage}</ErrorBox>
                )}

                <LoginForm nextPath={nextPath} />

                <SeparatorWithText text={t('separator')} />

                <div className="space-y-3">
                    <GoogleButton />
                    <FacebookButton />
                </div>

                <p className="text-muted-foreground text-center text-sm">
                    {t('noAccount')}{' '}
                    <Link
                        href="/rejestracja"
                        className="text-primary font-bold hover:underline"
                    >
                        {t('registerCta')}
                    </Link>
                </p>
            </div>
        </div>
    );
}
