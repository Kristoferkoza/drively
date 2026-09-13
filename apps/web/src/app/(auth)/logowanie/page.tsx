import Link from 'next/link';

import { ErrorBox } from '@/components/ErrorBox';
import { LogoLink } from '@/components/LogoLink';
import { SeparatorWithText } from '@/components/SeparatorWithText';

import { createNextPathHref, sanitizeNextPath } from '@/lib/auth/next-path';
import { getRememberedNextPath } from '@/lib/auth/remembered-next-path';
import { BRAND_NAME } from '@/lib/brand';
import { authRoutes, publicRoutes } from '@/lib/routes';
import { authPageMetadata } from '@/lib/seo/metadata';

import { FacebookButton } from './components/FacebookButton';
import { GoogleButton } from './components/GoogleButton';
import { LoginForm } from './components/LoginForm';

export const metadata = authPageMetadata(
    'Logowanie',
    `Zaloguj się do ${BRAND_NAME}, aby wrócić do nauki teorii, kursów i komunikacji ze szkołą jazdy.`,
);
const SOCIAL_AUTH_ERROR_MESSAGES = new Map([
    [
        'email_exists',
        'Konto z tym adresem e-mail już istnieje. Zaloguj się hasłem.',
    ],
    ['inactive_account', 'To konto jest nieaktywne.'],
    ['invalid_provider', 'Wybrany dostawca logowania nie jest obsługiwany.'],
    ['invalid_session', 'Sesja logowania wygasła. Spróbuj ponownie.'],
    ['invalid_state', 'Sesja logowania wygasła. Spróbuj ponownie.'],
    ['missing_code', 'Dostawca nie zwrócił kodu autoryzacyjnego.'],
    [
        'missing_email',
        'Dostawca nie przekazał adresu e-mail. Udostępnij e-mail i spróbuj ponownie.',
    ],
    ['provider_cancelled', 'Logowanie zostało przerwane u dostawcy.'],
    ['provider_error', 'Nie udało się potwierdzić logowania u dostawcy.'],
    [
        'provider_not_configured',
        'Logowanie społecznościowe nie jest jeszcze skonfigurowane.',
    ],
]);

type LoginPageProps = {
    searchParams: Promise<{ socialAuthError?: string; next?: string }>;
};

const getSocialAuthErrorMessage = (code?: string): string | null => {
    if (!code) return null;
    return SOCIAL_AUTH_ERROR_MESSAGES.get(code) ?? 'Nie udało się zalogować.';
};

const LoginPage = async ({ searchParams }: LoginPageProps) => {
    const { socialAuthError, next } = await searchParams;
    const socialAuthErrorMessage = getSocialAuthErrorMessage(socialAuthError);
    const nextPath = sanitizeNextPath(next) ?? (await getRememberedNextPath());
    const registerHref = nextPath
        ? createNextPathHref(authRoutes.register.format(), nextPath)
        : authRoutes.register.format();

    return (
        <div className="flex min-h-full flex-col justify-center space-y-8 p-6 sm:p-10 lg:py-12">
            {/* pr-16 below lg: the layout's floating theme toggle sits here */}
            <div className="flex items-center justify-between pr-16 lg:pr-0">
                <LogoLink />
                <Link
                    href={publicRoutes.home.format()}
                    className="focus-visible:focus-ring text-muted-foreground hover:text-foreground inline-flex items-center rounded-md text-sm transition-colors max-sm:min-h-11"
                >
                    Strona główna
                </Link>
            </div>
            <div className="mx-auto w-full max-w-md space-y-6">
                <div className="space-y-1 text-center">
                    <h1 className="font-heading text-3xl font-bold tracking-tight">
                        Witaj ponownie
                    </h1>
                    <p className="text-muted-foreground">
                        Zaloguj się, aby kontynuować naukę
                    </p>
                </div>

                {socialAuthErrorMessage && (
                    <ErrorBox>{socialAuthErrorMessage}</ErrorBox>
                )}

                <LoginForm nextPath={nextPath} />

                <SeparatorWithText text="lub" />

                <div className="space-y-3">
                    <GoogleButton />
                    <FacebookButton />
                </div>

                <p className="text-muted-foreground text-center text-sm">
                    Nie masz jeszcze konta?{' '}
                    <Link
                        href={registerHref}
                        // The answer at the end of a sentence: padding would
                        // stretch the line, so the reach grows around it.
                        className="text-primary-text relative font-bold hover:underline max-sm:after:absolute max-sm:after:-inset-x-2 max-sm:after:-inset-y-[13px] max-sm:after:content-['']"
                    >
                        Zarejestruj się
                    </Link>
                </p>
            </div>
        </div>
    );
};

export default LoginPage;
