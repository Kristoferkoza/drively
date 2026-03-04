import { CalendarDays, Car } from 'lucide-react';

import { Badge } from '@/components/ui/badge';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';
import type { WorkLesson } from '../lib/schemas';

const toHm = (t: string) => (t.length >= 5 ? t.slice(0, 5) : t);

export function UpcomingLessonsCard({
    schoolUuid,
    lessons,
}: {
    schoolUuid: string;
    lessons: WorkLesson[];
}) {
    const upcoming = lessons.slice(0, 3);
    const moreCount = Math.max(0, lessons.length - upcoming.length);

    return (
        <DashboardCardWrapper
            title="Nadchodzące lekcje"
            schoolUuid={schoolUuid}
            href="nadchodzace-lekcje"
            icon={CalendarDays}
            contentClassName="px-4 pt-2"
        >
            {upcoming.length === 0 ? (
                <p className="text-muted-foreground py-4 text-center text-sm">
                    Brak zaplanowanych zajęć
                </p>
            ) : (
                <div className="space-y-3">
                    {upcoming.map((lesson) => (
                        <div
                            key={lesson.uuid}
                            className="bg-muted/50 hover:bg-muted/80 rounded-md px-4 py-2 transition-colors"
                        >
                            <div className="flex items-center gap-3">
                                <div className="flex flex-col items-center w-10">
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

                                <Badge variant="primary">
                                    Kat. {lesson.category}
                                </Badge>
                            </div>
                        </div>
                    ))}

                    {moreCount > 0 && (
                        <p className="text-primary mt-1 text-center text-sm font-bold">
                            +{moreCount} więcej
                        </p>
                    )}
                </div>
            )}
        </DashboardCardWrapper>
    );
}
