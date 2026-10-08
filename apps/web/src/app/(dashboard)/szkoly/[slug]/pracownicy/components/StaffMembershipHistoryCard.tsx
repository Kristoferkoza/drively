import { DateTime } from '@/components/time/DateTime';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { formatCountPl } from '@/utils/pluralize-pl';
import { safeGet } from '@/utils/safe-get';

import {
    describeTeachingChange,
    diffPermissions,
    formatPermissionKeyLabel,
} from '../lib/membership-history';
import type {
    StaffMembershipAuditEntry,
    StaffMembershipAuditHistory,
} from '../lib/schemas';

const ACTION_VARIANTS: Record<
    StaffMembershipAuditEntry['action'],
    BadgeVariant
> = {
    STATE_CHANGED: 'pending',
    PERMISSIONS_CHANGED: 'default',
    TEACHING_CHANGED: 'default',
};

const AuditEntryDetails = ({ entry }: { entry: StaffMembershipAuditEntry }) => {
    switch (entry.action) {
        case 'STATE_CHANGED':
            return (
                <p className="text-sm">
                    Status: {entry.fromStatusLabel || '-'} →{' '}
                    {entry.toStatusLabel || '-'}
                </p>
            );
        case 'TEACHING_CHANGED':
            return (
                <div className="space-y-1 text-sm">
                    {describeTeachingChange(
                        entry.fromTeaching,
                        entry.toTeaching,
                    ).map((line) => (
                        <p key={line}>{line}</p>
                    ))}
                </div>
            );
        case 'PERMISSIONS_CHANGED':
            return <PermissionsChange entry={entry} />;
        default: {
            const unhandled: never = entry.action;
            return unhandled;
        }
    }
};

const PermissionsChange = ({ entry }: { entry: StaffMembershipAuditEntry }) => {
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

/** The parent fetches this only for `canManageStaffPermissions`, matching the endpoint's gate. */
export const StaffMembershipHistoryCard = ({
    history,
}: StaffMembershipHistoryCardProps) => {
    const items = history?.items ?? [];

    return (
        <Card>
            <CardHeader>
                <CardTitle>Historia zmian członkostwa</CardTitle>
                <CardDescription>
                    Kto, kiedy i co zmienił w statusie, uprawnieniach,
                    kategoriach albo numerze ewidencyjnym tej osoby.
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
                                        variant={
                                            safeGet(
                                                ACTION_VARIANTS,
                                                entry.action,
                                            ) ?? 'default'
                                        }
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
