import { Badge } from '@/components/ui/badge';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';

import { cn } from '@/lib/cn';
import {
    getEnabledPermissionAreas,
    getMembershipAccessLabel,
    type WorkPermissions,
} from '@/lib/work-permissions';

export const SchoolMembershipAccess = ({
    permissions,
    className,
    maxVisibleAreas = 3,
}: {
    permissions: WorkPermissions;
    className?: string;
    maxVisibleAreas?: number;
}) => {
    const accessLabel = getMembershipAccessLabel(permissions);
    const areas = getEnabledPermissionAreas(permissions);

    const visibleAreas = areas.slice(0, maxVisibleAreas);
    const hiddenAreas = areas.slice(maxVisibleAreas);

    return (
        <div className={cn('flex flex-wrap items-center gap-2', className)}>
            <Badge>{accessLabel}</Badge>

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
