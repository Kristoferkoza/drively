import Link from 'next/link';

import {
    BookOpen,
    Car,
    FolderOpen,
    MapPin,
    MoreHorizontal,
    PackageCheck,
    User,
} from 'lucide-react';

import { IconText } from '@/components/IconText';
import { LessonStatusBadge } from '@/components/status';
import { TimeRange } from '@/components/time/TimeRange';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';

import type {
    DrivingLesson as Lesson,
    LessonSchedulingOptions,
} from '@/lib/lesson/schemas';
import { schoolRoutes } from '@/lib/routes';

import { CancelLessonDialog } from './CancelLessonDialog';
import { CompleteLessonButton } from './CompleteLessonButton';
import { LessonDocumentationDialog } from './LessonDocumentationDialog';
import { LessonScheduleDialog } from './LessonScheduleDialog';
import { NoShowLessonButton } from './NoShowLessonButton';

interface UpcomingLessonItemProps {
    lesson: Lesson;
    schoolSlug: string;
    schedulingOptions?: LessonSchedulingOptions | null;
}

const actionTriggerClassName = 'w-full justify-start';

const LessonActionsPopover = ({
    lesson,
    schoolSlug,
    schedulingOptions,
}: UpcomingLessonItemProps) => {
    const canManagePlannedLesson =
        lesson.status === 'scheduled' || lesson.status === 'proposed';
    const canReschedule =
        canManagePlannedLesson &&
        lesson.canReschedule &&
        Boolean(schedulingOptions);
    const canCancel = canManagePlannedLesson && lesson.canCancel;
    const canMarkNoShow = lesson.status === 'scheduled' && lesson.canMarkNoShow;
    const canComplete = lesson.status === 'scheduled' && lesson.canComplete;
    const canViewDocumentation = lesson.status === 'completed';
    const hasActions =
        canReschedule ||
        canCancel ||
        canMarkNoShow ||
        canComplete ||
        canViewDocumentation;

    if (!hasActions) return null;

    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button
                    size="xs"
                    variant="outline"
                    icon={MoreHorizontal}
                    aria-label="Akcje lekcji"
                >
                    Akcje
                </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-52 space-y-2 p-2">
                {canReschedule && schedulingOptions && (
                    <LessonScheduleDialog
                        schoolSlug={schoolSlug}
                        options={schedulingOptions}
                        lesson={lesson}
                        triggerClassName={actionTriggerClassName}
                    />
                )}
                {canCancel && (
                    <CancelLessonDialog
                        schoolSlug={schoolSlug}
                        lessonUuid={lesson.uuid}
                        triggerClassName={actionTriggerClassName}
                    />
                )}
                {canMarkNoShow && (
                    <NoShowLessonButton
                        schoolSlug={schoolSlug}
                        lessonUuid={lesson.uuid}
                        triggerClassName={actionTriggerClassName}
                    />
                )}
                {canComplete && (
                    <CompleteLessonButton
                        schoolSlug={schoolSlug}
                        lessonUuid={lesson.uuid}
                        triggerClassName={actionTriggerClassName}
                    />
                )}
                {canViewDocumentation && (
                    <>
                        <LessonDocumentationDialog
                            schoolSlug={schoolSlug}
                            lessonUuid={lesson.uuid}
                            triggerClassName={actionTriggerClassName}
                        />
                        <Button
                            asChild
                            variant="outline"
                            size="xs"
                            icon={FolderOpen}
                            className={actionTriggerClassName}
                        >
                            <Link
                                href={schoolRoutes.lessonDocumentation.format({
                                    schoolSlug,
                                    lessonUuid: lesson.uuid,
                                })}
                            >
                                Historia i korekty
                            </Link>
                        </Button>
                    </>
                )}
            </PopoverContent>
        </Popover>
    );
};

export const UpcomingLessonItem = ({
    lesson,
    schoolSlug,
    schedulingOptions,
}: UpcomingLessonItemProps) => (
    <div className="bg-muted rounded-md px-4 py-3 transition-colors">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="flex items-center gap-3 lg:w-28 lg:shrink-0">
                <TimeRange
                    startTime={lesson.startTime}
                    endTime={lesson.endTime}
                />

                <div className="bg-border hidden h-8 w-px lg:block" />
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                    <p className="min-w-0 truncate text-sm font-bold">
                        {lesson.studentName}
                    </p>
                    <LessonStatusBadge
                        status={lesson.status}
                        compact
                        hideScheduled
                    />
                    {lesson.sourceType === 'driving_hour_balance' && (
                        <Badge variant="secondary">Saldo godzin</Badge>
                    )}
                    <Badge variant="primary">Kat. {lesson.category}</Badge>
                    {lesson.vehicleUnavailable && (
                        <Badge variant="warning">Pojazd niedostępny</Badge>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <IconText
                        icon={Car}
                        size="xs"
                        className="max-w-full min-w-0"
                        textClassName="truncate"
                        childrenAsText
                    >
                        {lesson.vehicleName}
                    </IconText>
                    <IconText
                        icon={User}
                        size="xs"
                        className="max-w-full min-w-0"
                        textClassName="truncate"
                        childrenAsText
                    >
                        {lesson.instructorName}
                    </IconText>
                    <IconText
                        icon={BookOpen}
                        size="xs"
                        className="max-w-full min-w-0"
                        textClassName="truncate"
                        childrenAsText
                    >
                        {lesson.topicLabel}
                    </IconText>
                    {lesson.startLocation && (
                        <IconText
                            icon={MapPin}
                            size="xs"
                            className="max-w-full min-w-0"
                            textClassName="truncate"
                            childrenAsText
                        >
                            {lesson.startLocation}
                        </IconText>
                    )}
                    {lesson.sourceType === 'driving_hour_balance' && (
                        <IconText
                            icon={PackageCheck}
                            size="xs"
                            className="max-w-full min-w-0"
                            textClassName="truncate"
                            childrenAsText
                        >
                            {lesson.serviceName || 'Jazdy doszkalające'}
                        </IconText>
                    )}
                </div>

                {lesson.startLocationNote && (
                    <p className="text-muted-foreground text-xs">
                        Dojazd: {lesson.startLocationNote}
                    </p>
                )}
                {lesson.status === 'proposed' && (
                    <p className="text-muted-foreground text-xs">
                        Kursant musi potwierdzić termin najpóźniej 24 godziny
                        przed startem.
                    </p>
                )}
                {lesson.vehicleUnavailable &&
                    (lesson.status === 'scheduled' ||
                        lesson.status === 'proposed') && (
                        <p className="text-danger-text text-xs">
                            Status przypisanego pojazdu zmienił się po
                            zaplanowaniu tej jazdy. Przypisz inny pojazd.
                        </p>
                    )}
                {lesson.status === 'completed' && lesson.completionNote && (
                    <p className="text-muted-foreground text-xs">
                        Notatka: {lesson.completionNote}
                    </p>
                )}
                {lesson.status === 'no_show' && lesson.noShowNote && (
                    <p className="text-muted-foreground text-xs">
                        Nieobecność: {lesson.noShowNote}
                    </p>
                )}
            </div>

            <div className="flex shrink-0 justify-end">
                <LessonActionsPopover
                    lesson={lesson}
                    schoolSlug={schoolSlug}
                    schedulingOptions={schedulingOptions}
                />
            </div>
        </div>
    </div>
);
