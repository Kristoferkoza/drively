'use client';

import { useId, useState, useTransition } from 'react';

import { ShieldAlert, ShieldCheck, ShieldX } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/formatters/date';

import { requestEmailVerificationAction } from '../lib/email-verification-actions';
import type { UserAccount } from '../lib/schemas';

const getVerificationMeta = (status: UserAccount['verificationStatus']) => {
    switch (status) {
        case 'VERIFIED':
            return {
                title: 'Konto zweryfikowane',
                description: 'Twój adres e-mail został potwierdzony.',
                icon: ShieldCheck,
                wrapperClassName: 'bg-green-600/5 border-green-600/20',
                iconColor: 'green',
            } as const;
        case 'PENDING':
            return {
                title: 'Weryfikacja w toku',
                description: 'Sprawdź skrzynkę e-mail i dokończ weryfikację.',
                icon: ShieldAlert,
                wrapperClassName: 'bg-yellow-500/10 border-yellow-500/25',
                iconColor: 'yellow',
            } as const;
        case 'UNVERIFIED':
            return {
                title: 'Konto niezweryfikowane',
                description:
                    'Twój adres e-mail nie został jeszcze potwierdzony.',
                icon: ShieldX,
                wrapperClassName: 'bg-destructive/5 border-destructive/20',
                iconColor: 'red',
            } as const;
    }
};

interface AccountVerificationPanelProps {
    account: UserAccount;
}

export const AccountVerificationPanel = ({
    account,
}: AccountVerificationPanelProps) => {
    const id = useId();
    const titleId = `${id}-profile-verification-title`;
    const [verificationMessage, setVerificationMessage] = useState<
        string | null
    >(null);
    const [verificationError, setVerificationError] = useState<string | null>(
        null,
    );
    const [debugVerificationUrl, setDebugVerificationUrl] = useState<
        string | null
    >(null);
    const [isVerificationPending, startVerificationTransition] =
        useTransition();

    const verification = getVerificationMeta(account.verificationStatus);
    const showRequestButton = account.verificationStatus !== 'VERIFIED';

    const handleRequestVerification = () => {
        setVerificationMessage(null);
        setVerificationError(null);
        setDebugVerificationUrl(null);

        startVerificationTransition(async () => {
            const result = await requestEmailVerificationAction();
            if (!result.success) {
                setVerificationError(
                    result.message ??
                        'Nie udało się wysłać linku weryfikacyjnego.',
                );
                return;
            }

            setVerificationMessage(
                result.message ??
                    'Wysłaliśmy link potwierdzający adres e-mail.',
            );
            setDebugVerificationUrl(result.debugEmailVerificationUrl ?? null);
        });
    };

    return (
        <div className="space-y-3">
            <header className="space-y-1">
                <h3 id={titleId} className="text-base leading-tight font-bold">
                    Weryfikacja
                </h3>
                <p className="text-muted-foreground text-sm">
                    Status weryfikacji Twojego konta
                </p>
            </header>

            <div
                aria-labelledby={titleId}
                className={cn(
                    'rounded-lg border p-4',
                    'flex items-start gap-4',
                    verification.wrapperClassName,
                )}
            >
                <BgIcon
                    icon={verification.icon}
                    color={verification.iconColor}
                    size="xl"
                />

                <div className="min-w-0 flex-1">
                    <p className="font-bold">{verification.title}</p>
                    <p className="text-muted-foreground text-sm">
                        {verification.description}
                    </p>

                    {account.emailVerifiedAt && (
                        <p className="text-muted-foreground mt-2 text-xs">
                            Potwierdzono:{' '}
                            {formatDateTime(account.emailVerifiedAt)}
                        </p>
                    )}

                    {showRequestButton && (
                        <div className="mt-4 space-y-3">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleRequestVerification}
                                disabled={isVerificationPending}
                            >
                                {isVerificationPending ? (
                                    <>
                                        <Spinner />
                                        Wysyłanie...
                                    </>
                                ) : (
                                    'Wyślij link weryfikacyjny'
                                )}
                            </Button>

                            {verificationMessage && (
                                <p className="text-sm text-green-700">
                                    {verificationMessage}
                                </p>
                            )}

                            {verificationError && (
                                <p className="text-destructive text-sm">
                                    {verificationError}
                                </p>
                            )}

                            {debugVerificationUrl && (
                                <a
                                    href={debugVerificationUrl}
                                    className="text-primary block text-xs break-all underline underline-offset-4"
                                >
                                    Link testowy: {debugVerificationUrl}
                                </a>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
