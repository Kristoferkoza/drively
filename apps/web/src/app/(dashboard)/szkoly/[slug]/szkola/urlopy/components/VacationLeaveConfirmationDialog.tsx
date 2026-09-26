import Link from 'next/link';

import { AlertTriangle, ArrowRight, Save } from 'lucide-react';

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { formatDate } from '@/lib/formatters/date';
import type {
    DrivingLesson,
    LessonSchedulingOptions,
} from '@/lib/lesson/schemas';
import { schoolRoutes } from '@/lib/routes';

import { CancelLessonDialog } from '../../../lekcje/nadchodzace/components/CancelLessonDialog';
import { LessonScheduleDialog } from '../../../lekcje/nadchodzace/components/LessonScheduleDialog';
import {
    VACATION_CONFLICT_OWNER_NOTE,
    type VacationConfirmation,
    type VacationConflictLesson,
} from './vacation-leave-editor-helpers';

const getUpcomingLessonsHref = (schoolSlug: string, studentName: string) =>
    `${schoolRoutes.lessonTab.format({
        schoolSlug,
        tab: 'nadchodzace',
    })}?szukaj=${encodeURIComponent(studentName)}`;

const getLessonDateTimeLabel = (lesson: VacationConflictLesson) =>
    `${formatDate(lesson.date)}, ${lesson.from}-${lesson.to}`;

interface VacationConflictActionsProps {
    schoolSlug: string;
    previewLesson: VacationConflictLesson;
    lesson: DrivingLesson | undefined;
    schedulingOptions: LessonSchedulingOptions | null;
}

const VacationConflictActions = ({
    schoolSlug,
    previewLesson,
    lesson,
    schedulingOptions,
}: VacationConflictActionsProps) => {
    const canReschedule = Boolean(lesson?.canReschedule && schedulingOptions);
    const canCancel = Boolean(lesson?.canCancel);
    const showFallbackLink = !canReschedule && !canCancel;

    return (
        <div className="flex flex-wrap gap-2">
            {lesson?.canReschedule && schedulingOptions && (
                <LessonScheduleDialog
                    schoolSlug={schoolSlug}
                    options={schedulingOptions}
                    lesson={lesson}
                    triggerClassName="w-full justify-start sm:w-auto"
                />
            )}

            {lesson?.canCancel && (
                <CancelLessonDialog
                    schoolSlug={schoolSlug}
                    lessonUuid={lesson.uuid}
                    triggerClassName="w-full justify-start sm:w-auto"
                />
            )}

            {showFallbackLink && (
                <>
                    <p className="w-full text-xs">
                        {VACATION_CONFLICT_OWNER_NOTE}
                    </p>
                    <Button
                        asChild
                        size="sm"
                        variant="outline"
                        icon={ArrowRight}
                        className="w-full justify-start sm:w-auto"
                    >
                        <Link
                            href={getUpcomingLessonsHref(
                                schoolSlug,
                                previewLesson.studentName,
                            )}
                        >
                            Otwórz lekcje
                        </Link>
                    </Button>
                </>
            )}
        </div>
    );
};

interface VacationConflictItemProps {
    schoolSlug: string;
    previewLesson: VacationConflictLesson;
    lesson: DrivingLesson | undefined;
    schedulingOptions: LessonSchedulingOptions | null;
}

const VacationConflictItem = ({
    schoolSlug,
    previewLesson,
    lesson,
    schedulingOptions,
}: VacationConflictItemProps) => (
    <div className="bg-background/80 space-y-3 rounded-lg p-3">
        <div className="space-y-1">
            <p className="font-bold">{previewLesson.summary}</p>
            <p className="text-xs">{previewLesson.studentName}</p>
            <p className="text-muted-foreground text-xs">
                {getLessonDateTimeLabel(previewLesson)}
            </p>
        </div>

        <VacationConflictActions
            schoolSlug={schoolSlug}
            previewLesson={previewLesson}
            lesson={lesson}
            schedulingOptions={schedulingOptions}
        />
    </div>
);

interface VacationLeaveConfirmationDialogProps {
    schoolSlug: string;
    confirmation: VacationConfirmation | null;
    lessonByUuid: Map<string, DrivingLesson>;
    schedulingOptions: LessonSchedulingOptions | null;
    pending: boolean;
    onClose: () => void;
    onConfirm: () => void;
}

export const VacationLeaveConfirmationDialog = ({
    schoolSlug,
    confirmation,
    lessonByUuid,
    schedulingOptions,
    pending,
    onClose,
    onConfirm,
}: VacationLeaveConfirmationDialogProps) => {
    const hasLessonConflicts = Boolean(
        confirmation?.preview.hasLessonConflicts,
    );

    return (
        <AlertDialog
            open={confirmation !== null}
            onOpenChange={(open) => {
                if (open) return;
                onClose();
            }}
        >
            <AlertDialogContent className="max-h-[calc(100vh-2rem)] overflow-hidden sm:max-w-2xl">
                <AlertDialogHeader className="min-h-0 justify-items-stretch text-left">
                    <AlertDialogTitle>Potwierdzić urlop?</AlertDialogTitle>
                    <AlertDialogDescription asChild>
                        <div className="max-h-[calc(100vh-12rem)] w-full space-y-4 overflow-y-auto pr-1 text-left text-sm">
                            {confirmation && (
                                <>
                                    <div className="w-full rounded-md border p-4">
                                        <p className="font-bold">
                                            {confirmation.rangeLabel}
                                        </p>
                                        <p className="text-muted-foreground mt-1">
                                            Liczba dni kalendarzowych:{' '}
                                            {confirmation.calendarDaysCount}
                                        </p>
                                        <p className="text-muted-foreground">
                                            Dni z grafiku instruktora do
                                            pominięcia:{' '}
                                            {
                                                confirmation.skippedWorkingDaysCount
                                            }
                                        </p>
                                    </div>

                                    {confirmation.skippedWorkingDates.length >
                                        0 && (
                                        <div className="w-full rounded-md border p-4">
                                            <p className="mb-2 font-bold">
                                                Dni robocze w wybranym zakresie
                                            </p>
                                            <div className="flex flex-wrap gap-2">
                                                {confirmation.skippedWorkingDates.map(
                                                    (date) => (
                                                        <span
                                                            key={date}
                                                            className="bg-muted rounded-md px-2 py-1 text-xs"
                                                        >
                                                            {formatDate(date)}
                                                        </span>
                                                    ),
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {confirmation.preview.hasLessonConflicts ? (
                                        <div className="bg-destructive/10 text-danger-text w-full space-y-3 rounded-md p-4">
                                            <div className="flex gap-3">
                                                <AlertTriangle
                                                    className="mt-0.5 size-4 shrink-0"
                                                    aria-hidden="true"
                                                />
                                                <div className="space-y-1">
                                                    <p className="font-bold">
                                                        W wybranym urlopie są
                                                        zaplanowane lekcje:{' '}
                                                        {
                                                            confirmation.preview
                                                                .conflictingLessonsCount
                                                        }
                                                        .
                                                    </p>
                                                    <p>
                                                        Najpierw przełóż albo
                                                        odwołaj te lekcje. Potem
                                                        uruchom podgląd urlopu
                                                        ponownie.
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="space-y-2">
                                                {confirmation.preview.conflictingLessons.map(
                                                    (lesson) => (
                                                        <VacationConflictItem
                                                            key={lesson.uuid}
                                                            schoolSlug={
                                                                schoolSlug
                                                            }
                                                            previewLesson={
                                                                lesson
                                                            }
                                                            lesson={lessonByUuid.get(
                                                                lesson.uuid,
                                                            )}
                                                            schedulingOptions={
                                                                schedulingOptions
                                                            }
                                                        />
                                                    ),
                                                )}
                                            </div>
                                            <p className="text-xs font-bold">
                                                Nie potwierdzisz urlopu, dopóki
                                                powyższe lekcje z nim kolidują.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="text-muted-foreground w-full rounded-md border p-4">
                                            Nie znaleziono przyszłych lekcji
                                            kolidujących z tym urlopem.
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={pending}>
                        Wróć
                    </AlertDialogCancel>
                    <AlertDialogAction
                        onClick={onConfirm}
                        disabled={pending || hasLessonConflicts}
                    >
                        {pending ? <Spinner /> : <Save className="size-4" />}
                        Potwierdź urlop
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
};
