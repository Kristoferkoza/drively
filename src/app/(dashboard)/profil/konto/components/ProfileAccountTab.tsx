'use client';

import { useId, useMemo } from 'react';

import {
    Calendar,
    Clock,
    LockKeyhole,
    ShieldAlert,
    ShieldCheck,
    ShieldX,
} from 'lucide-react';

import { cn } from '@/lib/cn';
import { formatDate, formatDateTime } from '@/utils/date';

import type { UserAccount } from '../lib/schemas';
import { AccountInfoTile } from './AccountInfoTile';

interface ProfileAccountTabProps {
    initialAccount: UserAccount;
}

const statusMeta = {
    ACTIVE: {
        label: 'Aktywne',
        dotClassName: 'bg-green-600',
        icon: ShieldCheck,
        iconWrapperClassName: 'bg-green-600/10 text-green-600',
    },
    SUSPENDED: {
        label: 'Zawieszone',
        dotClassName: 'bg-yellow-500',
        icon: ShieldAlert,
        iconWrapperClassName: 'bg-yellow-500/15 text-yellow-500',
    },
    INACTIVE: {
        label: 'Nieaktywne',
        dotClassName: 'bg-destructive',
        icon: ShieldX,
        iconWrapperClassName: 'bg-destructive/10 text-destructive',
    },
} as const;

const verificationMeta = {
    VERIFIED: {
        title: 'Konto zweryfikowane',
        description: 'Twój adres e-mail został potwierdzony.',
        icon: ShieldCheck,
        wrapperClassName: 'bg-green-600/5 border-green-600/20',
        iconWrapperClassName: 'bg-green-600/10 text-green-600',
    },
    PENDING: {
        title: 'Weryfikacja w toku',
        description: 'Sprawdź skrzynkę e-mail i dokończ weryfikację.',
        icon: ShieldAlert,
        wrapperClassName: 'bg-yellow-500/10 border-yellow-500/25',
        iconWrapperClassName: 'bg-yellow-500/15 text-yellow-500',
    },
    UNVERIFIED: {
        title: 'Konto niezweryfikowane',
        description: 'Twój adres e-mail nie został jeszcze potwierdzony.',
        icon: ShieldX,
        wrapperClassName: 'bg-destructive/5 border-destructive/20',
        iconWrapperClassName: 'bg-destructive/10 text-destructive',
    },
} as const;

export const ProfileAccountTab = ({
    initialAccount,
}: ProfileAccountTabProps) => {
    const id = useId();
    const titleId = `${id}-profile-account-title`;
    const verificationTitleId = `${id}-profile-verification-title`;

    const createdAtLabel = useMemo(
        () => formatDate(initialAccount.createdAt, { long: true }),
        [initialAccount.createdAt],
    );

    const lastLoginLabel = useMemo(() => {
        if (!initialAccount.lastLoginAt) return '—';
        return formatDateTime(initialAccount.lastLoginAt);
    }, [initialAccount.lastLoginAt]);

    const lastPasswordChangeLabel = useMemo(() => {
        if (!initialAccount.lastPasswordChangeAt) return null;
        return formatDateTime(initialAccount.lastPasswordChangeAt);
    }, [initialAccount.lastPasswordChangeAt]);

    const status = statusMeta[initialAccount.status];
    const verification = verificationMeta[initialAccount.verificationStatus];

    const VerificationIcon = verification.icon;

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
                    iconWrapperClassName={status.iconWrapperClassName}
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
                    iconWrapperClassName={
                        initialAccount.twoFactorEnabled
                            ? 'bg-green-600/10 text-green-600'
                            : 'bg-yellow-500/15 text-yellow-500'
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
                    <div
                        className={cn(
                            'size-12 shrink-0 rounded-full',
                            'flex items-center justify-center',
                            verification.iconWrapperClassName,
                        )}
                    >
                        <VerificationIcon
                            className="size-6 shrink-0"
                            aria-hidden="true"
                        />
                    </div>

                    <div className="min-w-0 flex-1">
                        <p className="font-bold">{verification.title}</p>
                        <p className="text-muted-foreground text-sm">
                            {verification.description}
                        </p>
                    </div>
                </div>
            </div>
        </section>
    );
};
