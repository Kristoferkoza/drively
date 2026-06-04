import { CheckCircle2, PauseCircle, XCircle } from 'lucide-react';

import { cn } from '@/lib/cn';

import type { UserAccount } from '../lib/schemas';
import { AccountInfoTile } from './AccountInfoTile';

const getStatusMeta = (status: UserAccount['status']) => {
    switch (status) {
        case 'ACTIVE':
            return {
                label: 'Aktywne',
                dotClassName: 'bg-green-600',
                icon: CheckCircle2,
                iconColor: 'green',
            } as const;
        case 'SUSPENDED':
            return {
                label: 'Zawieszone',
                dotClassName: 'bg-yellow-500',
                icon: PauseCircle,
                iconColor: 'yellow',
            } as const;
        case 'INACTIVE':
            return {
                label: 'Nieaktywne',
                dotClassName: 'bg-destructive',
                icon: XCircle,
                iconColor: 'red',
            } as const;
    }
};

interface AccountStatusTileProps {
    status: UserAccount['status'];
}

export const AccountStatusTile = ({ status }: AccountStatusTileProps) => {
    const meta = getStatusMeta(status);

    return (
        <AccountInfoTile
            icon={meta.icon}
            label="Status konta"
            iconColor={meta.iconColor}
        >
            <div className="flex items-center gap-2">
                <span
                    className={cn('size-2 rounded-full', meta.dotClassName)}
                    aria-hidden="true"
                />
                <span className="text-sm font-bold">{meta.label}</span>
                <span className="sr-only">Status konta: {meta.label}</span>
            </div>
        </AccountInfoTile>
    );
};
