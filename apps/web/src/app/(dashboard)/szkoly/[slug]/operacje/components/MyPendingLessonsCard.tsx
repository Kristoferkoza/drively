import Link from 'next/link';

import { CalendarClock, ClipboardCheck, MapPin, PhoneCall } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { IconText } from '@/components/IconText';
import { TimeRange } from '@/components/time/TimeRange';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { formatDate } from '@/lib/formatters/date';
import type { DrivingLesson } from '@/lib/lesson/schemas';
import { schoolRoutes } from '@/lib/routes';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';

const PENDING_LESSONS_LIMIT = 4;

const getStudentHref = (schoolSlug: string, lesson: DrivingLesson) => {
    if (!lesson.courseEnrollmentUuid) return null;

    return schoolRoutes.studentTab.format({
        schoolSlug,
        courseUuid: lesson.courseEnrollmentUuid,
        tab: 'lekcje',
    });
};

export const MyPendingLessonsCard = ({
    schoolSlug,
    lessons,
    marker,
}: {
    schoolSlug: string;
    lessons: DrivingLesson[];
    /** Set on the standalone tab, where this card is the whole subject. */
    marker?: boolean;
}) => {
    const visibleLessons = lessons.slice(0, PENDING_LESSONS_LIMIT);
    const moreCount = Math.max(0, lessons.length - visibleLessons.length);

    return (
        <DashboardCardWrapper
            title="Do rozliczenia"
            marker={marker}
            description="Zaległe jazdy z poprzednich dni"
            icon={ClipboardCheck}
            iconColor="yellow"
            headerRight={
                <Button variant="outline" size="sm" asChild>
                    <Link
                        href={schoolRoutes.lessonTab.format({
                            schoolSlug,
                            tab: 'przeszle',
                        })}
                    >
                        Przeszłe lekcje
                    </Link>
                </Button>
            }
            contentClassName="px-4 pt-2"
        >
            {visibleLessons.length === 0 ? (
                <EmptyState
                    icon={ClipboardCheck}
                    title="Brak zaległych jazd"
                    description="Zaplanowane jazdy z poprzednich dni pojawią się tutaj, dopóki nie oznaczysz ich jako odbyte albo nieobecność."
                    variant="inline"
                />
            ) : (
                <div className="space-y-3">
                    {visibleLessons.map((lesson) => {
                        const studentHref = getStudentHref(schoolSlug, lesson);

                        return (
                            <div
                                key={lesson.uuid}
                                className="border-destructive/20 bg-destructive/5 rounded-md border px-4 py-3"
                            >
                                <div className="flex items-start gap-3">
                                    <TimeRange
                                        startTime={lesson.startTime}
                                        endTime={lesson.endTime}
                                    />

                                    <div className="min-w-0 flex-1 space-y-2">
                                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                            <div className="min-w-0 space-y-1">
                                                {studentHref ? (
                                                    <Link
                                                        href={studentHref}
                                                        className="hover:text-primary-text block truncate text-sm font-bold transition-colors"
                                                    >
                                                        {lesson.studentName}
                                                    </Link>
                                                ) : (
                                                    <p className="truncate text-sm font-bold">
                                                        {lesson.studentName}
                                                    </p>
                                                )}
                                                <p className="text-muted-foreground truncate text-xs">
                                                    {lesson.topicLabel}
                                                </p>
                                            </div>

                                            <Badge
                                                variant="destructive"
                                                className="w-fit shrink-0"
                                            >
                                                {formatDate(lesson.date)}
                                            </Badge>
                                        </div>

                                        <div className="text-muted-foreground space-y-1 text-xs">
                                            <IconText
                                                icon={CalendarClock}
                                                iconClassName="size-3"
                                                className="truncate"
                                            >
                                                Oznacz lekcję jako odbytą albo
                                                nieobecność kursanta
                                            </IconText>

                                            {lesson.studentPhone && (
                                                <IconText
                                                    icon={PhoneCall}
                                                    iconClassName="size-3"
                                                    className="truncate"
                                                >
                                                    <a
                                                        href={`tel:${lesson.studentPhone.replace(/\s/g, '')}`}
                                                        className="hover:text-primary-text transition-colors"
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
                        );
                    })}

                    {moreCount > 0 && (
                        <p className="text-primary-text mt-1 text-center text-sm font-bold">
                            +{moreCount} więcej do rozliczenia
                        </p>
                    )}
                </div>
            )}
        </DashboardCardWrapper>
    );
};
