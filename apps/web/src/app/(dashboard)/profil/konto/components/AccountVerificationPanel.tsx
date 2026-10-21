'use client';

import { useId, useState, useTransition } from 'react';

import { ShieldAlert, ShieldCheck, ShieldX } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { formatDateTime } from '@/lib/formatters/date';

import { requestEmailVerificationAction } from '../lib/actions/email-verification';
import type { UserAccount } from '../lib/schemas';

const getVerificationMeta = (status: UserAccount['verificationStatus']) => {
    switch (status) {
        case 'VERIFIED':
            return {
                title: 'Konto zweryfikowane',
                description: 'Twój adres e-mail został potwierdzony.',
                icon: ShieldCheck,
                variant: 'success',
                badgeLabel: 'Zweryfikowane',
            } as const;
        case 'PENDING':
            return {
                title: 'Weryfikacja w toku',
                description: 'Sprawdź skrzynkę e-mail i dokończ weryfikację.',
                icon: ShieldAlert,
                variant: 'warning',
                badgeLabel: 'W toku',
            } as const;
        case 'UNVERIFIED':
            return {
                title: 'Konto niezweryfikowane',
                description:
                    'Twój adres e-mail nie został jeszcze potwierdzony.',
                icon: ShieldX,
                variant: 'destructive',
                badgeLabel: 'Niezweryfikowane',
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
    const [isVerificationPending, startVerificationTransition] =
        useTransition();

    const verification = getVerificationMeta(account.verificationStatus);
    const showRequestButton = account.verificationStatus !== 'VERIFIED';

    const handleRequestVerification = () => {
        setVerificationMessage(null);
        setVerificationError(null);
        startVerificationTransition(async () => {
            const result = await requestEmailVerificationAction();
            if (!result.success) {
                setVerificationError(
                    result.message ??
                        'Nie udało się wysłać linku potwierdzającego. Spróbuj ponownie za chwilę.',
                );
                return;
            }

            setVerificationMessage(
                result.message ??
                    'Wysłaliśmy link potwierdzający adres e-mail.',
            );
        });
    };

    return (
        <div className="space-y-3">
            <header className="space-y-1">
                <Heading level={3} id={titleId} className="leading-tight">
                    Weryfikacja
                </Heading>
                <p className="text-muted-foreground text-sm">
                    Status weryfikacji Twojego konta
                </p>
            </header>

            <div
                aria-labelledby={titleId}
                className="border-border flex items-start gap-4 rounded-lg border p-4"
            >
                <verification.icon
                    className="text-muted-foreground mt-0.5 size-6 shrink-0"
                    aria-hidden="true"
                />

                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold">{verification.title}</p>
                        <Badge variant={verification.variant}>
                            {verification.badgeLabel}
                        </Badge>
                    </div>
                    <p className="text-muted-foreground mt-1 text-sm">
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
                                loading={isVerificationPending}
                            >
                                Wyślij link potwierdzający
                            </Button>

                            {verificationMessage && (
                                <p className="text-success-text text-sm">
                                    {verificationMessage}
                                </p>
                            )}

                            {verificationError && (
                                <p className="text-danger-text text-sm">
                                    {verificationError}
                                </p>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
