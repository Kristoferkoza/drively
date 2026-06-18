import Link from 'next/link';

import { CalendarClock, Car, MapPin, PhoneCall } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { IconText } from '@/components/IconText';
import { TimeRange } from '@/components/time/TimeRange';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import type { DrivingLesson } from '@/lib/lesson/schemas';
import { schoolRoutes } from '@/lib/routes';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';

const TODAY_LESSONS_LIMIT = 4;

export const MyTodayLessonsCard = ({
    schoolUuid,
    lessons,
}: {
    schoolUuid: string;
    lessons: DrivingLesson[];
}) => {
    const visibleLessons = lessons.slice(0, TODAY_LESSONS_LIMIT);
    const moreCount = Math.max(0, lessons.length - visibleLessons.length);

    return (
        <DashboardCardWrapper
            title="Dzisiaj prowadzę"
            description="Najbliższe jazdy przypisane do Ciebie"
            schoolUuid={schoolUuid}
            icon={CalendarClock}
            iconColor="green"
            headerRight={
                <Button variant="outline" size="sm" asChild>
                    <Link
                        href={schoolRoutes.lessonTab.format({
                            schoolUuid,
                            tab: 'nadchodzace',
                        })}
                    >
                        Plan lekcji
                    </Link>
                </Button>
            }
            contentClassName="px-4 pt-2"
        >
            {visibleLessons.length === 0 ? (
                <EmptyState
                    icon={CalendarClock}
                    title="Brak jazd na dzisiaj"
                    description="Gdy szkoła przypisze Ci lekcje na bieżący dzień, pojawią się tutaj."
                    variant="inline"
                />
            ) : (
                <div className="space-y-3">
                    {visibleLessons.map((lesson) => (
                        <div
                            key={lesson.uuid}
                            className="bg-muted/50 hover:bg-muted/80 rounded-md px-4 py-3 transition-colors"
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

                                    <div className="text-muted-foreground space-y-1 text-xs">
                                        <IconText
                                            icon={Car}
                                            iconClassName="size-3"
                                            className="truncate"
                                        >
                                            {lesson.vehicleName}
                                        </IconText>

                                        {lesson.studentPhone && (
                                            <IconText
                                                icon={PhoneCall}
                                                iconClassName="size-3"
                                                className="truncate"
                                            >
                                                <a
                                                    href={`tel:${lesson.studentPhone}`}
                                                    className="hover:text-primary transition-colors"
                                                >
                                                    {lesson.studentPhone}
                                                </a>
                                            </IconText>
                                        )}

                                        {lesson.startLocation && (
                                            <IconText
                                                icon={MapPin}
                                                iconClassName="size-3"
                                                className="truncate"
                                            >
                                                {lesson.startLocation}
                                            </IconText>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}

                    {moreCount > 0 && (
                        <p className="text-primary mt-1 text-center text-sm font-bold">
                            +{moreCount} więcej dzisiaj
                        </p>
                    )}
                </div>
            )}
        </DashboardCardWrapper>
    );
};
