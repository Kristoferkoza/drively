'use client';

import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';

import { CheckCircle2, MailCheck, XCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { confirmEmail } from '../../../lib/actions';

interface ConfirmEmailCardProps {
    uid: string;
    token: string;
}

export const ConfirmEmailCard = ({ uid, token }: ConfirmEmailCardProps) => {
    const t = useTranslations('auth.confirmEmail');
    const [isPending, startTransition] = useTransition();
    const [status, setStatus] = useState<'pending' | 'success' | 'error'>(
        'pending',
    );
    const [message, setMessage] = useState<string | null>(null);

    useEffect(() => {
        startTransition(async () => {
            const result = await confirmEmail({ uid, token });
            if (!result.success) {
                setStatus('error');
                setMessage(result.message ?? t('errors.confirmFailed'));
                return;
            }

            setStatus('success');
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps -- t jest stabilne w ramach locale, nie chcemy ponawiac zadania przy kazdym renderze
    }, [token, uid]);

    if (status === 'success') {
        return (
            <div className="text-center">
                <div className="bg-primary/10 mx-auto mb-6 flex size-16 items-center justify-center rounded-full">
                    <CheckCircle2
                        className="text-primary size-8"
                        aria-hidden="true"
                    />
                </div>
                <h1 className="text-foreground mb-3 text-3xl font-bold">
                    {t('successTitle')}
                </h1>
                <p className="text-muted-foreground mb-6">
                    {t('successMessage')}
                </p>
                <Button asChild className="w-full">
                    <Link href="/logowanie">{t('goToLogin')}</Link>
                </Button>
            </div>
        );
    }

    if (status === 'error') {
        return (
            <div className="text-center">
                <div className="bg-destructive/10 mx-auto mb-6 flex size-16 items-center justify-center rounded-full">
                    <XCircle
                        className="text-destructive size-8 shrink-0"
                        aria-hidden="true"
                    />
                </div>
                <h1 className="text-foreground mb-3 text-3xl font-bold">
                    {t('errorTitle')}
                </h1>
                <p className="text-muted-foreground mb-6">
                    {message ?? t('errorFallbackMessage')}
                </p>
                <Button asChild className="w-full">
                    <Link href="/profil/konto">{t('backToAccount')}</Link>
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
                        className="text-primary size-8 shrink-0"
                        aria-hidden="true"
                    />
                )}
            </div>
            <h1 className="text-foreground mb-3 text-3xl font-bold">
                {t('pendingTitle')}
            </h1>
            <p className="text-muted-foreground">{t('pendingMessage')}</p>
        </div>
    );
};
