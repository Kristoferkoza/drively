import Link from 'next/link';

import { LogoLink } from '@/components/LogoLink';

import { authPageMetadata } from '@/lib/seo/metadata';

import { RegisterWizard } from './components/RegisterWizard';

export const metadata = authPageMetadata(
    'Rejestracja',
    'Załóż konto w Drivingo i rozpocznij naukę teorii oraz wygodne prowadzenie kursu prawa jazdy.',
);
export default function RegistrationPage() {
    return (
        <div className="flex flex-col gap-8 p-6 sm:p-10 lg:py-12">
            <div className="flex items-center justify-between">
                <LogoLink />
                <Link
                    href="/logowanie"
                    className="focus-ring text-muted-foreground hover:text-foreground rounded-sm text-sm transition-colors"
                >
                    Masz konto? Zaloguj się
                </Link>
            </div>

            <div className="mx-auto w-full max-w-md">
                <div className="mb-6 space-y-1">
                    <h1 className="text-3xl font-bold">Załóż konto</h1>
                    <p className="text-muted-foreground text-sm">
                        Bezpłatny dostęp do pełnej bazy pytań egzaminacyjnych.
                    </p>
                </div>
                <RegisterWizard />
            </div>
        </div>
    );
}
