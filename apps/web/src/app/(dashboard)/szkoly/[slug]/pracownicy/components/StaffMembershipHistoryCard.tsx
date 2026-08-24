import { DateTime } from '@/components/time/DateTime';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { formatCountPl } from '@/utils/pluralizePl';

import {
    diffPermissions,
    formatPermissionKeyLabel,
} from '../lib/membershipHistory';
import type {
    StaffMembershipAuditEntry,
    StaffMembershipAuditHistory,
} from '../lib/schemas';

const getActionVariant = (
    action: StaffMembershipAuditEntry['action'],
): BadgeVariant => (action === 'PERMISSIONS_CHANGED' ? 'default' : 'pending');

const AuditEntryDetails = ({ entry }: { entry: StaffMembershipAuditEntry }) => {
    if (entry.action === 'STATE_CHANGED') {
        return (
            <p className="text-sm">
                Status: {entry.fromStatusLabel || '-'} →{' '}
                {entry.toStatusLabel || '-'}
            </p>
        );
    }

    const { granted, revoked } = diffPermissions(
        entry.fromPermissions,
        entry.toPermissions,
    );
    if (granted.length === 0 && revoked.length === 0) return null;

    return (
        <div className="space-y-1 text-sm">
            {granted.length > 0 && (
                <p>
                    Nadano: {granted.map(formatPermissionKeyLabel).join(', ')}
                </p>
            )}
            {revoked.length > 0 && (
                <p>
                    Odebrano: {revoked.map(formatPermissionKeyLabel).join(', ')}
                </p>
            )}
        </div>
    );
};

interface StaffMembershipHistoryCardProps {
    history: StaffMembershipAuditHistory | null;
}

/**
 * The accountability trail the "Role i uprawnienia" card promises but never
 * showed (QA-WEB-043): who changed a colleague's status or permissions, when,
 * and what changed. Only rendered for viewers who could reach it, the parent
 * page fetches it exclusively for `canManageStaffPermissions` and otherwise
 * passes `null`, matching the endpoint's own gate.
 */
export const StaffMembershipHistoryCard = ({
    history,
}: StaffMembershipHistoryCardProps) => {
    const items = history?.items ?? [];

    return (
        <Card>
            <CardHeader>
                <CardTitle>Historia zmian członkostwa</CardTitle>
                <CardDescription>
                    Kto, kiedy i co zmienił w statusie albo uprawnieniach tej
                    osoby.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
                {history === null && (
                    <p className="text-muted-foreground text-sm">
                        Nie udało się pobrać historii zmian.
                    </p>
                )}
                {history !== null && items.length === 0 && (
                    <p className="text-muted-foreground text-sm">
                        Brak zmian w historii tego członkostwa.
                    </p>
                )}
                {items.length > 0 && (
                    <ol className="space-y-3">
                        {items.map((entry) => (
                            <li
                                key={entry.uuid}
                                className="bg-muted/20 rounded-md border p-3"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <Badge
                                        variant={getActionVariant(entry.action)}
                                    >
                                        {entry.actionLabel}
                                    </Badge>
                                    <DateTime
                                        date={entry.createdAt}
                                        format="datetime"
                                        className="text-muted-foreground text-xs"
                                    />
                                </div>
                                <p className="mt-2 text-sm font-bold">
                                    {entry.actorName || 'System'}
                                </p>
                                <div className="mt-1">
                                    <AuditEntryDetails entry={entry} />
                                </div>
                                {entry.reason && (
                                    <p className="text-muted-foreground mt-1 text-xs">
                                        {entry.reason}
                                    </p>
                                )}
                            </li>
                        ))}
                    </ol>
                )}
                {history !== null && history.totalCount > items.length && (
                    <p className="text-muted-foreground text-xs">
                        Pokazano {items.length} z najnowszych{' '}
                        {formatCountPl(history.totalCount, {
                            one: 'wpisu',
                            few: 'wpisów',
                            many: 'wpisów',
                        })}
                        .
                    </p>
                )}
            </CardContent>
        </Card>
    );
};
