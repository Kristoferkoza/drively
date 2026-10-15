import { BookOpen, Car, MapPin, PackageCheck, User } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { LessonStatusBadge } from '@/components/status';
import { TimeRange } from '@/components/time/TimeRange';
import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';
import type {
    DrivingLesson as Lesson,
    LessonSchedulingOptions,
} from '@/lib/lesson/schemas';

import { getSettlementLessonAnchor } from '../../lib/settlement-lesson';
import { LessonActionsMenu } from './LessonActionsMenu';

interface UpcomingLessonItemProps {
    lesson: Lesson;
    schoolSlug: string;
    schedulingOptions?: LessonSchedulingOptions | null;
    /** The lesson a link opened the list for. */
    highlighted?: boolean;
}

export const UpcomingLessonItem = ({
    lesson,
    schoolSlug,
    schedulingOptions,
    highlighted = false,
}: UpcomingLessonItemProps) => (
    <div
        id={highlighted ? getSettlementLessonAnchor(lesson.uuid) : undefined}
        aria-current={highlighted || undefined}
        className={cn(
            'bg-muted rounded-md px-4 py-3 transition-colors',
            highlighted && 'ring-primary scroll-mt-24 ring-2',
        )}
    >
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
                    {lesson.awaitingSettlement && (
                        <Badge variant="warning">Do potwierdzenia</Badge>
                    )}
                    {lesson.awaitingSignature && (
                        <Badge variant="warning">Czeka na podpis</Badge>
                    )}
                    {lesson.sourceType === 'driving_hour_balance' && (
                        <Badge variant="default">Saldo godzin</Badge>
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
                <LessonActionsMenu
                    lesson={lesson}
                    schoolSlug={schoolSlug}
                    schedulingOptions={schedulingOptions}
                />
            </div>
        </div>
    </div>
);
