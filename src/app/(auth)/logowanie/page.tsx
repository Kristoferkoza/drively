import Link from 'next/link';
import { LoginForm } from './components/LoginForm';
import { Separator } from '@/components/ui/separator';
import { GoogleButton } from './components/GoogleButton';

export default function LoginPage() {
    return (
        <div className='space-y-6'>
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
