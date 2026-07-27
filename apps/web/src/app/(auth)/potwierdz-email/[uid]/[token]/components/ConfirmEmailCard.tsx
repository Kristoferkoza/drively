'use client';

import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';

import { CheckCircle2, MailCheck, XCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { createNextPathHref } from '@/lib/auth/next-path';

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
        ? createNextPathHref('/logowanie', nextPath)
        : '/logowanie';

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
            <div className="text-center">
                <div className="bg-primary/10 mx-auto mb-6 flex size-16 items-center justify-center rounded-full">
                    <CheckCircle2
                        className="text-primary-text size-8"
                        aria-hidden="true"
                    />
                </div>
                <h1 className="text-foreground mb-3 text-3xl font-bold">
                    E-mail został potwierdzony
                </h1>
                <p className="text-muted-foreground mb-6">
                    Dziękujemy. Status weryfikacji konta zostanie odświeżony po
                    ponownym wejściu w profil.
                </p>
                <Button asChild className="w-full">
                    <Link href={loginHref}>Przejdź do logowania</Link>
                </Button>
            </div>
        );
    }

    if (status === 'error') {
        return (
            <div className="text-center">
                <div className="bg-destructive/10 mx-auto mb-6 flex size-16 items-center justify-center rounded-full">
                    <XCircle
                        className="text-danger-text size-8 shrink-0"
                        aria-hidden="true"
                    />
                </div>
                <h1 className="text-foreground mb-3 text-3xl font-bold">
                    Nie udało się potwierdzić e-maila
                </h1>
                <p className="text-muted-foreground mb-6">
                    {message ??
                        'Link potwierdzający jest nieprawidłowy albo wygasł.'}
                </p>
                <Button asChild className="w-full">
                    <Link href="/profil/konto">Wróć do konta</Link>
                </Button>
            </div>
        );
    }

    return (
        <div className="text-center">
            <div className="bg-primary/10 mx-auto mb-6 flex size-16 items-center justify-center rounded-full">
                {isPending ? (
                    <Spinner />
                ) : (
                    <MailCheck
                        className="text-primary-text size-8 shrink-0"
                        aria-hidden="true"
                    />
                )}
            </div>
            <h1 className="text-foreground mb-3 text-3xl font-bold">
                Potwierdzamy adres e-mail
            </h1>
            <p className="text-muted-foreground">
                Sprawdzamy link weryfikacyjny. To potrwa tylko chwilę.
            </p>
        </div>
    );
};
