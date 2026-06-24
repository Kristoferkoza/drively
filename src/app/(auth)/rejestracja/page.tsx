import Link from 'next/link';

import { LogoLink } from '@/components/LogoLink';

import { RegisterWizard } from './components/RegisterWizard';

export default function RegistrationPage() {
    return (
        <div className="flex min-h-full flex-col gap-8 p-6 sm:p-10 lg:justify-center">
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
                    <h1 className="text-2xl font-bold">Załóż konto</h1>
                    <p className="text-muted-foreground text-sm">
                        Bezpłatny dostęp do pełnej bazy pytań egzaminacyjnych.
                    </p>
                </div>
                <RegisterWizard />
            </div>
        </div>
    );
}
