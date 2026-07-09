import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';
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
                className={cn(
                    'flex flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between',
                    item.status === 'COMPLETED' && 'bg-green-600/10',
                    item.status === 'MISSING' && 'bg-yellow-500/12',
                )}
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
