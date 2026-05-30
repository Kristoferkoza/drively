'use client';

import { useId, useState, useTransition } from 'react';

import {
    Calendar,
    CheckCircle2,
    Clock,
    LockKeyhole,
    PauseCircle,
    ShieldAlert,
    ShieldCheck,
    ShieldX,
    XCircle,
} from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { cn } from '@/lib/cn';
import { formatDate, formatDateTime } from '@/utils/date';

import { requestEmailVerificationAction } from '../lib/email-verification-actions';
import type { UserAccount } from '../lib/schemas';
import { AccountInfoTile } from './AccountInfoTile';

interface ProfileAccountTabProps {
    initialAccount: UserAccount;
}

const statusMeta = {
    ACTIVE: {
        label: 'Aktywne',
        dotClassName: 'bg-green-600',
        icon: CheckCircle2,
        iconColor: 'green',
    },
    SUSPENDED: {
        label: 'Zawieszone',
        dotClassName: 'bg-yellow-500',
        icon: PauseCircle,
        iconColor: 'yellow',
    },
    INACTIVE: {
        label: 'Nieaktywne',
        dotClassName: 'bg-destructive',
        icon: XCircle,
        iconColor: 'red',
    },
} as const;

const verificationMeta = {
    VERIFIED: {
        title: 'Konto zweryfikowane',
        description: 'Twój adres e-mail został potwierdzony.',
        icon: ShieldCheck,
        wrapperClassName: 'bg-green-600/5 border-green-600/20',
        iconColor: 'green',
    },
    PENDING: {
        title: 'Weryfikacja w toku',
        description: 'Sprawdź skrzynkę e-mail i dokończ weryfikację.',
        icon: ShieldAlert,
        wrapperClassName: 'bg-yellow-500/10 border-yellow-500/25',
        iconColor: 'yellow',
    },
    UNVERIFIED: {
        title: 'Konto niezweryfikowane',
        description: 'Twój adres e-mail nie został jeszcze potwierdzony.',
        icon: ShieldX,
        wrapperClassName: 'bg-destructive/5 border-destructive/20',
        iconColor: 'red',
    },
} as const;

export const ProfileAccountTab = ({
    initialAccount,
}: ProfileAccountTabProps) => {
    const id = useId();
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
    const titleId = `${id}-profile-account-title`;
    const verificationTitleId = `${id}-profile-verification-title`;

    const status = statusMeta[initialAccount.status];
    const verification = verificationMeta[initialAccount.verificationStatus];

    const createdAtLabel = formatDate(initialAccount.createdAt, { long: true });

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

    const lastLoginLabel = initialAccount.lastLoginAt
        ? formatDateTime(initialAccount.lastLoginAt)
        : '—';

    const lastPasswordChangeLabel = initialAccount.lastPasswordChangeAt
        ? formatDateTime(initialAccount.lastPasswordChangeAt)
        : null;

    return (
        <section aria-labelledby={titleId} className="space-y-6">
            <header className="space-y-1">
                <h2 id={titleId} className="text-lg leading-tight font-bold">
                    Informacje o koncie
                </h2>
                <p className="text-muted-foreground text-sm">
                    Dane systemowe Twojego konta
                </p>
            </header>

            <div className="grid gap-4 sm:grid-cols-2">
                <AccountInfoTile
                    icon={status.icon}
                    label="Status konta"
                    iconColor={status.iconColor}
                >
                    <div className="flex items-center gap-2">
                        <span
                            className={cn(
                                'size-2 rounded-full',
                                status.dotClassName,
                            )}
                            aria-hidden="true"
                        />
                        <span className="text-sm font-bold">
                            {status.label}
                        </span>
                        <span className="sr-only">
                            Status konta: {status.label}
                        </span>
                    </div>
                </AccountInfoTile>

                <AccountInfoTile icon={Calendar} label="Data rejestracji">
                    <time
                        className="text-sm font-bold"
                        dateTime={initialAccount.createdAt.toISOString()}
                    >
                        {createdAtLabel}
                    </time>
                </AccountInfoTile>

                <AccountInfoTile icon={Clock} label="Ostatnie logowanie">
                    {initialAccount.lastLoginAt ? (
                        <time
                            className="text-sm font-bold"
                            dateTime={initialAccount.lastLoginAt.toISOString()}
                        >
                            {lastLoginLabel}
                        </time>
                    ) : (
                        <span className="text-sm font-bold">
                            {lastLoginLabel}
                        </span>
                    )}
                </AccountInfoTile>

                <AccountInfoTile
                    icon={LockKeyhole}
                    label="Bezpieczeństwo"
                    iconColor={
                        initialAccount.twoFactorEnabled ? 'green' : 'yellow'
                    }
                >
                    <div className="space-y-1">
                        <p className="text-sm">
                            <span className="text-muted-foreground">2FA:</span>{' '}
                            <span className="font-bold">
                                {initialAccount.twoFactorEnabled
                                    ? 'Włączone'
                                    : 'Wyłączone'}
                            </span>
                        </p>

                        {lastPasswordChangeLabel ? (
                            <p className="text-muted-foreground text-xs">
                                Ostatnia zmiana hasła: {lastPasswordChangeLabel}
                            </p>
                        ) : null}
                    </div>
                </AccountInfoTile>
            </div>

            <div className="space-y-3">
                <header className="space-y-1">
                    <h3
                        id={verificationTitleId}
                        className="text-base leading-tight font-bold"
                    >
                        Weryfikacja
                    </h3>
                    <p className="text-muted-foreground text-sm">
                        Status weryfikacji Twojego konta
                    </p>
                </header>

                <div
                    aria-labelledby={verificationTitleId}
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

                        {initialAccount.emailVerifiedAt ? (
                            <p className="text-muted-foreground mt-2 text-xs">
                                Potwierdzono:{' '}
                                {formatDateTime(initialAccount.emailVerifiedAt)}
                            </p>
                        ) : null}

                        {initialAccount.verificationStatus !== 'VERIFIED' ? (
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

                                {verificationMessage ? (
                                    <p className="text-sm text-green-700">
                                        {verificationMessage}
                                    </p>
                                ) : null}

                                {verificationError ? (
                                    <p className="text-destructive text-sm">
                                        {verificationError}
                                    </p>
                                ) : null}

                                {debugVerificationUrl ? (
                                    <a
                                        href={debugVerificationUrl}
                                        className="text-primary block text-xs break-all underline underline-offset-4"
                                    >
                                        Link testowy: {debugVerificationUrl}
                                    </a>
                                ) : null}
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>
        </section>
    );
};
