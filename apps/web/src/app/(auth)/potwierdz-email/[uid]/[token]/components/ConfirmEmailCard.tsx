'use client';

import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';

import { CheckCircle2, MailCheck, XCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { createNextPathHref } from '@/lib/auth/next-path';
import { authRoutes } from '@/lib/routes';

import { AuthResult } from '../../../../components/AuthResult';
import { confirmEmail } from '../../../lib/actions';

interface ConfirmEmailCardProps {
    uid: string;
    token: string;
    nextPath?: string | null;
}

export const ConfirmEmailCard = ({
    uid,
    token,
    nextPath,
}: ConfirmEmailCardProps) => {
    const [isPending, startTransition] = useTransition();
    const [status, setStatus] = useState<'pending' | 'success' | 'error'>(
        'pending',
    );
    const [message, setMessage] = useState<string | null>(null);
    const loginHref = nextPath
        ? createNextPathHref(authRoutes.login.format(), nextPath)
        : authRoutes.login.format();

    useEffect(() => {
        startTransition(async () => {
            const result = await confirmEmail({ uid, token });
            if (!result.success) {
                setStatus('error');
                setMessage(
                    result.message ??
                        'Nie udało się potwierdzić adresu e-mail.',
                );
                return;
            }

            setStatus('success');
        });
    }, [token, uid]);

    if (status === 'success') {
        return (
            <AuthResult
                icon={CheckCircle2}
                title="E-mail został potwierdzony"
                description="Dziękujemy. Status weryfikacji konta zostanie odświeżony po ponownym wejściu w profil."
            >
                <Button asChild className="w-full">
                    <Link href={loginHref}>Przejdź do logowania</Link>
                </Button>
            </AuthResult>
        );
    }

    if (status === 'error') {
        return (
            <AuthResult
                icon={XCircle}
                tone="danger"
                title="Nie udało się potwierdzić e-maila"
                description={
                    message ??
                    'Link potwierdzający jest nieprawidłowy albo wygasł.'
                }
            >
                {/* An expired link needs a new one, not the account page: this
                    screen is reached from an e-mail, so the reader is usually
                    signed out and /profil/konto only bounces them to login. */}
                <div className="space-y-3">
                    <Button asChild className="w-full">
                        <Link href={authRoutes.checkEmail.format()}>
                            Wyślij nowy link
                        </Link>
                    </Button>

                    <Button variant="outline" asChild className="w-full">
                        <Link href={loginHref}>Przejdź do logowania</Link>
                    </Button>
                </div>
            </AuthResult>
        );
    }

    return (
        <AuthResult
            icon={MailCheck}
            loading={isPending}
            title="Potwierdzamy adres e-mail"
            description="Sprawdzamy link potwierdzający. To potrwa tylko chwilę."
        />
    );
};
