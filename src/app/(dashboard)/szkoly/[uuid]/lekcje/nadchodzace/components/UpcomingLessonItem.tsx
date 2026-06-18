import { BookOpen, Car, MapPin, PackageCheck, User } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { TimeRange } from '@/components/time/TimeRange';
import { Badge } from '@/components/ui/badge';

import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';

import { LessonStatusBadge } from '../../../(upcoming-lessons)/components/LessonStatusBadge';
import type { Lesson } from '../lib/schemas';
import { CancelLessonDialog } from './CancelLessonDialog';
import { CompleteLessonButton } from './CompleteLessonButton';
import { LessonScheduleDialog } from './LessonScheduleDialog';
import { NoShowLessonButton } from './NoShowLessonButton';

interface UpcomingLessonItemProps {
    lesson: Lesson;
    schoolUuid: string;
    schedulingOptions?: LessonSchedulingOptions | null;
}

export const UpcomingLessonItem = ({
    lesson,
    schoolUuid,
    schedulingOptions,
}: UpcomingLessonItemProps) => (
    <div className="bg-muted rounded-md px-4 py-2 transition-colors">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
                <TimeRange
                    startTime={lesson.startTime}
                    endTime={lesson.endTime}
                />

                <div className="bg-border hidden h-8 w-px sm:block" />
            </div>

            <div className="min-w-0 flex-1 space-y-1">
                <p className="truncate text-sm font-bold">
                    {lesson.studentName}
                </p>

                <div className="flex flex-col gap-1 text-xs sm:flex-row sm:items-center sm:gap-3">
                    <IconText
                        icon={Car}
                        iconClassName="size-3"
                        className="truncate text-xs"
                    >
                        {lesson.vehicleName}
                    </IconText>
                    <IconText
                        icon={User}
                        iconClassName="size-3"
                        className="truncate text-xs"
                    >
                        {lesson.instructorName}
                    </IconText>
                    <IconText
                        icon={BookOpen}
                        iconClassName="size-3"
                        className="truncate text-xs"
                    >
                        {lesson.topicLabel}
                    </IconText>
                    {lesson.startLocation ? (
                        <IconText
                            icon={MapPin}
                            iconClassName="size-3"
                            className="truncate text-xs"
                        >
                            {lesson.startLocation}
                        </IconText>
                    ) : null}
                    {lesson.sourceType === 'driving_hour_balance' && (
                        <IconText
                            icon={PackageCheck}
                            iconClassName="size-3"
                            className="truncate text-xs"
                        >
                            {lesson.serviceName || 'Jazdy doszkalające'}
                        </IconText>
                    )}
                    {lesson.startLocationNote ? (
                        <p className="text-muted-foreground text-xs">
                            Dojazd: {lesson.startLocationNote}
                        </p>
                    ) : null}
                    {lesson.status === 'completed' && lesson.completionNote ? (
                        <p className="text-muted-foreground text-xs">
                            Notatka: {lesson.completionNote}
                        </p>
                    ) : null}
                    {lesson.status === 'no_show' && lesson.noShowNote ? (
                        <p className="text-muted-foreground text-xs">
                            Nieobecność: {lesson.noShowNote}
                        </p>
                    ) : null}
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
                <LessonStatusBadge status={lesson.status} />
                {lesson.sourceType === 'driving_hour_balance' && (
                    <Badge variant="secondary">Saldo godzin</Badge>
                )}
                <Badge variant="primary">Kat. {lesson.category}</Badge>
                {lesson.status === 'scheduled' &&
                    lesson.canReschedule &&
                    schedulingOptions && (
                        <LessonScheduleDialog
                            schoolUuid={schoolUuid}
                            options={schedulingOptions}
                            lesson={lesson}
                        />
                    )}
                {lesson.status === 'scheduled' && lesson.canCancel && (
                    <CancelLessonDialog
                        schoolUuid={schoolUuid}
                        lessonUuid={lesson.uuid}
                    />
                )}
                {lesson.status === 'scheduled' && lesson.canMarkNoShow && (
                    <NoShowLessonButton
                        schoolUuid={schoolUuid}
                        lessonUuid={lesson.uuid}
                    />
                )}
                {lesson.status === 'scheduled' && lesson.canComplete && (
                    <CompleteLessonButton
                        schoolUuid={schoolUuid}
                        lessonUuid={lesson.uuid}
                    />
                )}
            </div>
        </div>
    </div>
);
