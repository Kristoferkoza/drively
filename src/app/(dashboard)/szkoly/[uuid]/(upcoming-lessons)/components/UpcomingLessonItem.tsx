import { Car } from 'lucide-react';

import { Badge } from '@/components/ui/badge';

import type { WorkLesson } from '../lib/schemas';
import { LessonStatusBadge } from './LessonStatusBadge';

const toHm = (t: string) => (t.length >= 5 ? t.slice(0, 5) : t);

export const UpcomingLessonItem = ({ lesson }: { lesson: WorkLesson }) => (
    <div className="bg-muted/50 hover:bg-muted/80 rounded-md px-4 py-2 transition-colors">
        <div className="flex items-center gap-3">
            <div className="flex w-10 flex-col items-center">
                <span className="text-sm font-bold">
                    {toHm(lesson.startTime)}
                </span>
                <span className="text-muted-foreground text-xs">
                    {toHm(lesson.endTime)}
                </span>
            </div>

            <div className="bg-border h-8 w-px" />

            <div className="min-w-0 flex-1 space-y-1">
                <p className="truncate text-sm font-bold">
                    {lesson.studentName}
                </p>

                <div className="flex items-center gap-2">
                    <Car
                        className="text-muted-foreground size-3"
                        aria-hidden="true"
                    />
                    <span className="text-muted-foreground truncate text-xs">
                        {lesson.vehicleName}
                    </span>
                </div>
            </div>

            <div className="flex items-center gap-2">
                <LessonStatusBadge status={lesson.status} />
                <Badge variant="primary">Kat. {lesson.category}</Badge>
            </div>
        </div>
    </div>
);
