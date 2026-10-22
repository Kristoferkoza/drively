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
}

export const PermissionsSummary = ({
    permissions,
}: PermissionsSummaryProps) => {
    const enabledPermissions = PERMISSION_KEYS.filter((permission) =>
        hasPermission(permissions, permission),
    ).map(getPermissionLabel);
    const [first, ...hidden] = enabledPermissions;

    if (!first) return <>Brak</>;
    if (!hidden.length) return <span>{first}</span>;

    return (
        <span>
            <span>{first}</span>
            <span className="whitespace-nowrap">
                {` i ${hidden.length} więcej `}

                <Tooltip>
                    {/* The icon stays 16 px inside a line of text; the reach
                        around it grows to a thumb. An icon this size cannot be
                        drawn bigger without pushing the sentence apart. */}
                    <TooltipTrigger
                        className="relative inline-block align-middle after:absolute after:-inset-[14px] after:content-['']"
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
