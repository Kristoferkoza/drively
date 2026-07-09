import { LockKeyhole } from 'lucide-react';

import { formatDateTime } from '@/lib/formatters/date';

import type { UserAccount } from '../lib/schemas';
import { AccountInfoTile } from './AccountInfoTile';

interface AccountSecurityTileProps {
    twoFactorEnabled: UserAccount['twoFactorEnabled'];
    lastPasswordChangeAt: UserAccount['lastPasswordChangeAt'];
}

export const AccountSecurityTile = ({
    twoFactorEnabled,
    lastPasswordChangeAt,
}: AccountSecurityTileProps) => {
    const lastPasswordChangeLabel = lastPasswordChangeAt
        ? formatDateTime(lastPasswordChangeAt)
        : null;

    return (
        <AccountInfoTile
            icon={LockKeyhole}
            label="Bezpieczeństwo"
            iconColor={twoFactorEnabled ? 'green' : 'yellow'}
        >
            <div className="space-y-1">
                <p className="text-sm">
                    <span className="text-muted-foreground">2FA:</span>{' '}
                    <span className="font-bold">
                        {twoFactorEnabled ? 'Włączone' : 'Wyłączone'}
                    </span>
                </p>

                {lastPasswordChangeLabel && (
                    <p className="text-muted-foreground text-xs">
                        Ostatnia zmiana hasła: {lastPasswordChangeLabel}
                    </p>
                )}
            </div>
        </AccountInfoTile>
    );
};
