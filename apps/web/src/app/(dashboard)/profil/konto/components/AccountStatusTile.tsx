import { CheckCircle2, PauseCircle, XCircle } from 'lucide-react';

import { Badge } from '@/components/ui/badge';

import type { UserAccount } from '../lib/schemas';
import { AccountInfoTile } from './AccountInfoTile';

const getStatusMeta = (status: UserAccount['status']) => {
    switch (status) {
        case 'ACTIVE':
            return {
                label: 'Aktywne',
                icon: CheckCircle2,
                variant: 'success',
            } as const;
        case 'SUSPENDED':
            return {
                label: 'Zawieszone',
                icon: PauseCircle,
                variant: 'warning',
            } as const;
        case 'INACTIVE':
            return {
                label: 'Nieaktywne',
                icon: XCircle,
                variant: 'destructive',
            } as const;
    }
};

interface AccountStatusTileProps {
    status: UserAccount['status'];
}

export const AccountStatusTile = ({ status }: AccountStatusTileProps) => {
    const meta = getStatusMeta(status);

    return (
        <AccountInfoTile icon={meta.icon} label="Status konta">
            <Badge variant={meta.variant}>{meta.label}</Badge>
        </AccountInfoTile>
    );
};
