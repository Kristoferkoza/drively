import Link from 'next/link';

import { Separator } from '@/components/ui/separator';

import { GoogleButton } from './components/GoogleButton';
import { LoginForm } from './components/LoginForm';

export default function LoginPage() {
    return (
        <div className="max-w-4xl space-y-6">
            <div className="mb-8 space-y-2 text-center">
                <h1 className="text-2xl text-gray-950">Zaloguj się</h1>
                <p className="text-muted-foreground">
                    Witaj ponownie! Zaloguj się do swojego konta.
                </p>
            </div>

            <GoogleButton />

            <div className="relative">
                <Separator />
                <span className="bg-background text-muted-foreground absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-3 text-xs">
                    lub
                </span>
            </div>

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
    );
}
