import Link from 'next/link';

import { CalendarClock, Car, UserRound } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { IconText } from '@/components/IconText';
import { TimeRange } from '@/components/time/TimeRange';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import type { DrivingLesson } from '@/lib/lesson/schemas';
import { schoolRoutes } from '@/lib/routes';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';

const TOMORROW_LESSONS_LIMIT = 4;

export const TomorrowLessonsCard = ({
    schoolUuid,
    lessons,
}: {
    schoolUuid: string;
    lessons: DrivingLesson[];
}) => {
    const visibleLessons = lessons.slice(0, TOMORROW_LESSONS_LIMIT);
    const moreCount = Math.max(0, lessons.length - visibleLessons.length);

    return (
        <DashboardCardWrapper
            title="Jutro w szkole"
            description="Zaplanowane jazdy na kolejny dzień"
            schoolUuid={schoolUuid}
            icon={CalendarClock}
            iconColor="blue"
            headerRight={
                <Button variant="outline" size="sm" asChild>
                    <Link
                        href={`${schoolRoutes.lessonTab.format({
                            schoolUuid,
                            tab: 'nadchodzace',
                        })}?termin=tomorrow`}
                    >
                        Plan jutra
                    </Link>
                </Button>
            }
            contentClassName="px-4 pt-2"
        >
            {visibleLessons.length === 0 ? (
                <EmptyState
                    icon={CalendarClock}
                    title="Brak jazd na jutro"
                    description="Gdy pojawią się zaplanowane jazdy na kolejny dzień, biuro zobaczy je tutaj."
                    variant="inline"
                />
            ) : (
                <div className="space-y-3">
                    {visibleLessons.map((lesson) => (
                        <div
                            key={lesson.uuid}
                            className="bg-muted/50 rounded-md px-4 py-3"
                        >
                            <div className="flex items-start gap-3">
                                <TimeRange
                                    startTime={lesson.startTime}
                                    endTime={lesson.endTime}
                                />

                                <div className="min-w-0 flex-1 space-y-2">
                                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                        <div className="min-w-0 space-y-1">
                                            <p className="truncate text-sm font-bold">
                                                {lesson.studentName}
                                            </p>
                                            <p className="text-muted-foreground truncate text-xs">
                                                {lesson.topicLabel}
                                            </p>
                                        </div>

                                        <Badge
                                            variant="primary"
                                            className="w-fit shrink-0"
                                        >
                                            Kat. {lesson.category}
                                        </Badge>
                                    </div>

                                    <div className="text-muted-foreground flex flex-wrap gap-x-3 gap-y-1 text-xs">
                                        <IconText
                                            icon={UserRound}
                                            size="xs"
                                            className="min-w-0"
                                        >
                                            <span className="truncate">
                                                {lesson.instructorName}
                                            </span>
                                        </IconText>

                                        <IconText
                                            icon={Car}
                                            size="xs"
                                            className="min-w-0"
                                        >
                                            <span className="truncate">
                                                {lesson.vehicleName}
                                            </span>
                                        </IconText>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}

                    {moreCount > 0 && (
                        <p className="text-primary mt-1 text-center text-sm font-bold">
                            +{moreCount} więcej jutro
                        </p>
                    )}
                </div>
            )}
        </DashboardCardWrapper>
    );
};
