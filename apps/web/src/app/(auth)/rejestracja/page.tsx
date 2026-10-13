import Link from 'next/link';

import { Heading } from '@/components/Heading';
import { LogoLink } from '@/components/LogoLink';

import { createNextPathHref, sanitizeNextPath } from '@/lib/auth/next-path';
import { BRAND_NAME } from '@/lib/brand';
import { authRoutes } from '@/lib/routes';
import { authPageMetadata } from '@/lib/seo/metadata';

import { RegisterWizard } from './components/RegisterWizard';

export const metadata = authPageMetadata(
    'Rejestracja',
    `Załóż konto w ${BRAND_NAME} i rozpocznij naukę teorii oraz wygodne prowadzenie kursu prawa jazdy.`,
);
interface RegistrationPageProps {
    searchParams: Promise<{ next?: string }>;
}

const RegistrationPage = async ({ searchParams }: RegistrationPageProps) => {
    const { next } = await searchParams;
    const nextPath = sanitizeNextPath(next);
    const loginHref = nextPath
        ? createNextPathHref(authRoutes.login.format(), nextPath)
        : authRoutes.login.format();
    return (
        <div className="flex flex-col gap-6 p-6 sm:gap-8 sm:p-10 lg:py-12">
            {/* pr-16 below lg: the layout's floating theme toggle sits here */}
            <div className="flex items-center justify-between pr-16 lg:pr-0">
                <LogoLink />
                <Link
                    href={loginHref}
                    className="focus-visible:focus-ring text-muted-foreground hover:text-foreground inline-flex items-center rounded-md text-sm transition-colors max-sm:min-h-11"
                >
                    Masz konto? Zaloguj się
                </Link>
            </div>

            <div className="mx-auto w-full max-w-md">
                <div className="mb-4 space-y-1 sm:mb-6">
                    <Heading level={1}>Załóż konto</Heading>
                    <p className="text-muted-foreground text-sm">
                        Bezpłatny dostęp do pełnej bazy pytań egzaminacyjnych.
                    </p>
                </div>
                <RegisterWizard nextPath={nextPath} />
            </div>
        </div>
    );
};

export default RegistrationPage;
