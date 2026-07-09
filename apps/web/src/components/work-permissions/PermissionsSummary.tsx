import { InfoIcon } from 'lucide-react';

import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';

import {
    PERMISSION_KEYS,
    getPermissionLabel,
    hasPermission,
    type WorkPermissions,
} from '@/lib/work-permissions';

interface PermissionsSummaryProps {
    permissions: WorkPermissions;
    visibleCount?: number;
    showLabel?: boolean;
    visibleClassName?: string;
}

export const PermissionsSummary = ({
    permissions,
    visibleCount = 1,
    showLabel = false,
    visibleClassName,
}: PermissionsSummaryProps) => {
    const enabledPermissions = PERMISSION_KEYS.filter((permission) =>
        hasPermission(permissions, permission),
    ).map(getPermissionLabel);

    const label = showLabel ? 'Uprawnienia: ' : '';

    if (!enabledPermissions.length) {
        return (
            <>
                {label}
                Brak
            </>
        );
    }

    const count = Math.max(
        1,
        Math.min(visibleCount, enabledPermissions.length),
    );
    const visible = enabledPermissions.slice(0, count);
    const hidden = enabledPermissions.slice(count);

    if (!hidden.length) {
        return (
            <span>
                {label}
                <span className={visibleClassName}>{visible.join(', ')}</span>
            </span>
        );
    }

    return (
        <span>
            {label}
            <span className={visibleClassName}>{visible.join(', ')}</span>
            <span className="whitespace-nowrap">
                {` i ${hidden.length} więcej `}

                <Tooltip>
                    <TooltipTrigger
                        className="inline-block align-middle"
                        aria-label="Pokaż wszystkie uprawnienia pracownika"
                    >
                        <InfoIcon
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                    </TooltipTrigger>
                    <TooltipContent side="right" className="max-w-none">
                        <ul className="ml-4 list-disc">
                            {enabledPermissions.map((permission, idx) => (
                                <li key={idx}>{permission}</li>
                            ))}
                        </ul>
                    </TooltipContent>
                </Tooltip>
            </span>
        </span>
    );
};
