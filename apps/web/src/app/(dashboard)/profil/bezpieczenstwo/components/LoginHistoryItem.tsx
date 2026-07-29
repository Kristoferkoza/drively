// src/app/(dashboard)/profil/bezpieczenstwo/components/LoginHistoryItem.tsx
import { Clock, Monitor, Smartphone } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Badge } from '@/components/ui/badge';

import { formatDateTime } from '@/lib/formatters/date';

import type { LoginSession } from '../lib/schemas';
import { isMobile } from '../lib/utils';

export const LoginHistoryItem = ({ session }: { session: LoginSession }) => {
    const DeviceIcon = isMobile(session.device) ? Smartphone : Monitor;

    return (
        <div className="bg-muted/50 flex items-start gap-4 rounded-md p-4">
            <BgIcon icon={DeviceIcon} />

            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold">{session.device}</p>

                    {session.current && (
                        <Badge
                            variant="success"
                            className="text-xxs"
                            showIcon={false}
                        >
                            Obecna sesja
                        </Badge>
                    )}
                </div>

                <p className="text-muted-foreground text-sm">
                    {session.location}
                </p>

                <div className="text-muted-foreground mt-1 flex items-center gap-1 text-xs">
                    <Clock className="size-3 shrink-0" aria-hidden="true" />
                    {formatDateTime(session.date)}
                </div>
            </div>
        </div>
    );
};
