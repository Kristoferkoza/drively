import Link from 'next/link';

import { LogoLink } from '@/components/LogoLink';
import { SeparatorWithText } from '@/components/SeparatorWithText';

import { GoogleButton } from './components/GoogleButton';
import { LoginForm } from './components/LoginForm';
import { LoginVisual } from './components/LoginVisual';

export default function LoginPage() {
    return (
        <div className="grid h-full grid-cols-1 overflow-hidden lg:grid-cols-2">
            {/* FORM */}
            <div className="flex flex-col justify-center space-y-6 p-6 sm:p-10">
                <div className="flex justify-center">
                    <LogoLink href="/logowanie" />
                </div>
                <div className="mx-auto w-full max-w-md space-y-6">
                    <div className="space-y-2 text-center">
                        <h1 className="text-2xl font-bold text-gray-950">
                            Witaj ponownie
                        </h1>
                        <p className="text-muted-foreground">
                            Zaloguj się, aby kontynuować naukę jazdy
                        </p>
                    </div>

                    <GoogleButton />

                    <SeparatorWithText text="lub" />

                    <LoginForm />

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

            {/* VISUAL */}
            <LoginVisual />
        </div>
    );
}
