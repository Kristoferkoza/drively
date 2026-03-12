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
}

export const PermissionsSummary = ({
    permissions,
    visibleCount = 1,
}: PermissionsSummaryProps) => {
    const enabledPermissions = PERMISSION_KEYS.filter((permission) =>
        hasPermission(permissions, permission),
    ).map(getPermissionLabel);

    if (!enabledPermissions.length) {
        return (
            <>
                Uprawnienia: <b>Brak</b>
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
                Uprawnienia: <span>{visible.join(', ')}</span>
            </span>
        );
    }

    return (
        <span>
            Uprawnienia: <span>{visible.join(', ')}</span>
            <span className="whitespace-nowrap">
                {` i ${hidden.length} więcej `}

                <Tooltip>
                    <TooltipTrigger
                        className="inline-flex"
                        aria-label="Pokaż wszystkie uprawnienia pracownika"
                    >
                        <InfoIcon
                            className="size-4 shrink-0 text-gray-400"
                            aria-hidden="true"
                        />
                    </TooltipTrigger>
                    <TooltipContent className="max-w-none">
                        <ul className="ml-2 list-disc">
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
