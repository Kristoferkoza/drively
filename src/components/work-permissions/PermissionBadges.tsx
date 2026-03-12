import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';
import {
    PERMISSION_KEYS,
    getPermissionIcon,
    getPermissionLabel,
    hasPermission,
    type WorkPermissions,
} from '@/lib/work-permissions';

export const PermissionBadges = ({
    permissions,
    className,
}: {
    permissions: WorkPermissions;
    className?: string;
}) => {
    const enabled = PERMISSION_KEYS.filter((key) =>
        hasPermission(permissions, key),
    );

    if (enabled.length === 0) return null;

    return (
        <div className={cn('flex flex-wrap gap-2', className)}>
            {enabled.map((key) => {
                const Icon = getPermissionIcon(key);
                const label = getPermissionLabel(key);

                return (
                    <Badge key={key} title={label}>
                        <Icon className="size-3 shrink-0" aria-hidden="true" />
                        <span>{label}</span>
                    </Badge>
                );
            })}
        </div>
    );
};
