'use client';

import { useId } from 'react';

import { Calendar, Clock } from 'lucide-react';

import { Heading } from '@/components/Heading';

import { formatDate, formatDateTime } from '@/lib/formatters/date';

import type { UserAccount } from '../lib/schemas';
import { AccountInfoTile } from './AccountInfoTile';
import { AccountSecurityTile } from './AccountSecurityTile';
import { AccountStatusTile } from './AccountStatusTile';
import { AccountVerificationPanel } from './AccountVerificationPanel';

interface ProfileAccountTabProps {
    initialAccount: UserAccount;
}

export const ProfileAccountTab = ({
    initialAccount,
}: ProfileAccountTabProps) => {
    const id = useId();
    const titleId = `${id}-profile-account-title`;

    const createdAtLabel = formatDate(initialAccount.createdAt);
    const lastLoginLabel = initialAccount.lastLoginAt
        ? formatDateTime(initialAccount.lastLoginAt)
        : '-';

    return (
        <section aria-labelledby={titleId} className="space-y-6">
            <header className="space-y-1">
                <Heading level={2} className="leading-tight" id={titleId}>
                    Informacje o koncie
                </Heading>
                <p className="text-muted-foreground text-sm">
                    Status konta, ostatnie logowanie i zabezpieczenia
                </p>
            </header>

            <div className="grid gap-4 sm:grid-cols-2">
                <AccountStatusTile status={initialAccount.status} />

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

                <AccountSecurityTile
                    twoFactorEnabled={initialAccount.twoFactorEnabled}
                    lastPasswordChangeAt={initialAccount.lastPasswordChangeAt}
                />
            </div>

            <AccountVerificationPanel account={initialAccount} />
        </section>
    );
};
