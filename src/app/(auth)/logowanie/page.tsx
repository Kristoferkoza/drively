import Link from 'next/link';

import { LogoLink } from '@/components/LogoLink';
import { SeparatorWithText } from '@/components/SeparatorWithText';

// import { FacebookButton } from './components/FacebookButton';
// import { GoogleButton } from './components/GoogleButton';
import { LoginForm } from './components/LoginForm';

export default function LoginPage() {
    return (
        <div className="flex flex-col justify-center space-y-8 p-6 sm:p-10">
            <div className="flex justify-center">
                <LogoLink />
            </div>
            <div className="mx-auto w-full max-w-md space-y-6">
                <div className="space-y-1 text-center">
                    <h1 className="text-2xl font-bold text-gray-950">
                        Witaj ponownie
                    </h1>
                    <p className="text-muted-foreground">
                        Zaloguj się, aby kontynuować
                    </p>
                </div>

                <LoginForm />

                <SeparatorWithText text="lub" />

                {/* <div className="space-y-3">
                    <GoogleButton />
                    <FacebookButton />
                </div> */}

                <p className="text-muted-foreground text-center text-sm">
                    Nie masz jeszcze konta?{' '}
                    <Link
                        href="/rejestracja"
                        className="text-primary font-bold hover:underline"
                    >
                        Zarejestruj się
                    </Link>
                </p>
            </div>
        </div>
    );
}
