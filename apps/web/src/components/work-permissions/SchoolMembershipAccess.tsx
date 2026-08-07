import { Badge } from '@/components/ui/badge';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';

import { cn } from '@/lib/cn';
import {
    getEnabledPermissionAreas,
    type WorkPermissions,
} from '@/lib/work-permissions';

const MAX_VISIBLE_AREAS = 3;

export const SchoolMembershipAccess = ({
    roleLabel,
    permissions,
    className,
}: {
    roleLabel: string;
    permissions: WorkPermissions;
    className?: string;
}) => {
    const areas = getEnabledPermissionAreas(permissions);

    const visibleAreas = areas.slice(0, MAX_VISIBLE_AREAS);
    const hiddenAreas = areas.slice(MAX_VISIBLE_AREAS);

    return (
        <div className={cn('flex flex-wrap items-center gap-2', className)}>
            <Badge>{roleLabel}</Badge>

            {visibleAreas.map((area) => (
                <Badge key={area.key} variant="secondary">
                    {area.label}
                </Badge>
            ))}

            {hiddenAreas.length > 0 && (
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Badge>+{hiddenAreas.length} więcej</Badge>
                    </TooltipTrigger>
                    <TooltipContent>
                        <ul className="ml-4 list-disc">
                            {hiddenAreas.map((area) => (
                                <li key={area.key}>{area.label}</li>
                            ))}
                        </ul>
                    </TooltipContent>
                </Tooltip>
            )}
        </div>
    );
};
