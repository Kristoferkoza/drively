import { Badge } from '@/components/ui/badge';

import type { CourseReadiness } from '@/lib/course-readiness/schemas';
import {
    getReadinessItemStatusLabel,
    getReadinessItemStatusVariant,
} from '@/lib/status/readiness';

import { ReadinessStatusIcon } from './ReadinessStatusIcon';

export const CourseReadinessItems = ({
    items,
}: {
    items: CourseReadiness['items'];
}) => (
    <div className="grid gap-2">
        {items.map((item) => (
            <div
                key={item.key}
                // No status wash: the icon and the badge already carry the
                // state, and a green "done" fill is decoration, which colour is
                // not for here (DESIGN.md §5).
                className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between"
            >
                <div className="flex gap-3">
                    <ReadinessStatusIcon status={item.status} />
                    <div className="space-y-1">
                        <div className="text-sm font-bold">{item.label}</div>
                        {item.description && (
                            <p className="text-muted-foreground text-xs">
                                {item.description}
                            </p>
                        )}
                    </div>
                </div>
                <Badge
                    variant={getReadinessItemStatusVariant(item.status)}
                    showIcon={false}
                    className="w-fit"
                >
                    {getReadinessItemStatusLabel(item.status)}
                </Badge>
            </div>
        ))}
    </div>
);
