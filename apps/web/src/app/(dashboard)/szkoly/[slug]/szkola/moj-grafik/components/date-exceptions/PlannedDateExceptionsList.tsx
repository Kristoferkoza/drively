'use client';

import Link from 'next/link';

import {
    AlertTriangle,
    CalendarDays,
    CheckCircle2,
    Clock3,
    Trash2,
} from 'lucide-react';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import {
    VACATION_CONFLICT_OWNER_NOTE,
    getConflictLessonHref,
} from '../../../urlopy/components/vacation-leave-editor-helpers';
import {
    formatCalendarDays,
    getDefaultSummaryLabel,
    getDeleteLabel,
    getExceptionDateLabel,
    getExceptionKey,
    getExceptionTimeLabel,
} from './planned-date-exception-labels';
import {
    usePlannedDateExceptionsDelete,
    type PlannedDateExceptionsListProps,
} from './use-planned-date-exceptions-delete';

export const PlannedDateExceptionsList = ({
    title,
    description,
    emptyMessage,
    exceptions,
    badgeLabel,
    schoolSlug,
    canManageLessons,
    deleteAction,
    previewAction,
    allDateExceptions,
    summaryLabel,
    singleDeleteLabel,
    rangeDeleteLabel,
}: PlannedDateExceptionsListProps) => {
    const {
        formAction,
        pending,
        previewPendingKey,
        previewError,
        deleteConfirmation,
        setDeleteConfirmation,
        canDelete,
        shouldPreviewDelete,
        prepareDelete,
        confirmDelete,
    } = usePlannedDateExceptionsDelete({
        schoolSlug,
        deleteAction,
        previewAction,
        allDateExceptions,
        singleDeleteLabel,
        rangeDeleteLabel,
    });
    return (
        <>
            <Card>
                <CardHeader>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="space-y-1">
                            <CardTitle as="h4">{title}</CardTitle>
                            {description && (
                                <CardDescription>{description}</CardDescription>
                            )}
                        </div>
                        <Badge className="w-fit">
                            {summaryLabel
                                ? summaryLabel(exceptions.length)
                                : getDefaultSummaryLabel(exceptions.length)}
                        </Badge>
                    </div>
                </CardHeader>
                <CardContent className="space-y-3">
                    {previewError && (
                        <div className="bg-destructive/10 text-danger-text rounded-md p-4 text-sm font-bold">
                            {previewError}
                        </div>
                    )}

                    {exceptions.length === 0 ? (
                        <div className="bg-muted/30 text-muted-foreground rounded-md border border-dashed p-5 text-sm">
                            {emptyMessage}
                        </div>
                    ) : (
                        <ul className="divide-y overflow-hidden rounded-md border">
                            {exceptions.map((exception, index) => {
                                const exceptionUuids = exception.uuids;
                                const canDeleteException =
                                    canDelete && exceptionUuids.length > 0;
                                const exceptionKey = getExceptionKey(
                                    exception,
                                    index,
                                );
                                const deleteLabel = getDeleteLabel({
                                    exception,
                                    singleDeleteLabel,
                                    rangeDeleteLabel,
                                });
                                const deletePending =
                                    pending ||
                                    previewPendingKey === exceptionKey;
                                const deleteDisabled =
                                    pending || previewPendingKey !== null;

                                return (
                                    <li
                                        key={exceptionKey}
                                        className="bg-background flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between"
                                    >
                                        <div className="min-w-0 space-y-2">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <p className="flex min-w-0 items-center gap-2 font-bold">
                                                    <CalendarDays
                                                        className="size-4 shrink-0"
                                                        aria-hidden="true"
                                                    />
                                                    <span className="min-w-0 break-words">
                                                        {getExceptionDateLabel(
                                                            exception,
                                                        )}
                                                    </span>
                                                </p>
                                                <Badge className="shrink-0">
                                                    {badgeLabel}
                                                </Badge>
                                            </div>

                                            <p className="text-muted-foreground flex items-center gap-2 text-sm">
                                                <Clock3
                                                    className="size-4 shrink-0"
                                                    aria-hidden="true"
                                                />
                                                {getExceptionTimeLabel(
                                                    exception,
                                                )}
                                                {exception.daysCount > 1 && (
                                                    <span>
                                                        ·{' '}
                                                        {formatCalendarDays(
                                                            exception.daysCount,
                                                        )}
                                                    </span>
                                                )}
                                            </p>

                                            {exception.note && (
                                                <p className="text-muted-foreground text-sm">
                                                    {exception.note}
                                                </p>
                                            )}
                                        </div>

                                        {canDeleteException &&
                                            (shouldPreviewDelete ? (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    className="w-full shrink-0 sm:w-auto"
                                                    icon={Trash2}
                                                    loading={deletePending}
                                                    disabled={deleteDisabled}
                                                    onClick={() => {
                                                        void prepareDelete(
                                                            exception,
                                                            exceptionKey,
                                                        );
                                                    }}
                                                >
                                                    {deleteLabel}
                                                </Button>
                                            ) : (
                                                <form
                                                    action={formAction}
                                                    className="shrink-0"
                                                >
                                                    <input
                                                        type="hidden"
                                                        name="schoolSlug"
                                                        value={schoolSlug}
                                                    />
                                                    {exceptionUuids.map(
                                                        (uuid) => (
                                                            <input
                                                                key={uuid}
                                                                type="hidden"
                                                                name="exceptionUuids"
                                                                value={uuid}
                                                            />
                                                        ),
                                                    )}
                                                    <Button
                                                        type="submit"
                                                        variant="outline"
                                                        size="sm"
                                                        className="w-full sm:w-auto"
                                                        icon={Trash2}
                                                        loading={pending}
                                                    >
                                                        {deleteLabel}
                                                    </Button>
                                                </form>
                                            ))}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </CardContent>
            </Card>

            <ConfirmDialog
                open={deleteConfirmation !== null}
                onOpenChange={(open) => {
                    if (open) return;
                    setDeleteConfirmation(null);
                }}
                // The body scrolls on its own so the buttons stay on screen.
                contentClassName="overflow-hidden sm:max-w-2xl"
                variant="destructive"
                title={
                    deleteConfirmation?.preview.hasLessonConflicts
                        ? 'Nie można usunąć terminu'
                        : 'Potwierdzić usunięcie?'
                }
                description={
                    <div className="max-h-[calc(100vh-12rem)] w-full space-y-4 overflow-y-auto pr-1 text-left text-sm">
                        {deleteConfirmation && (
                            <>
                                <div className="w-full rounded-md border p-4">
                                    <p className="font-bold">
                                        {getExceptionDateLabel(
                                            deleteConfirmation.exception,
                                        )}
                                    </p>
                                    <p className="text-muted-foreground mt-1">
                                        {getExceptionTimeLabel(
                                            deleteConfirmation.exception,
                                        )}
                                        {deleteConfirmation.exception
                                            .daysCount > 1 &&
                                            ` · ${formatCalendarDays(
                                                deleteConfirmation.exception
                                                    .daysCount,
                                            )}`}
                                    </p>
                                </div>

                                {deleteConfirmation.preview
                                    .hasLessonConflicts ? (
                                    <div className="bg-destructive/10 text-danger-text w-full space-y-3 rounded-md p-4">
                                        <div className="flex gap-3">
                                            <AlertTriangle
                                                className="mt-0.5 size-4 shrink-0"
                                                aria-hidden="true"
                                            />
                                            <div className="space-y-1">
                                                <p className="font-bold">
                                                    Te lekcje zależą od
                                                    usuwanego wpisu:{' '}
                                                    {
                                                        deleteConfirmation
                                                            .preview
                                                            .conflictingLessonsCount
                                                    }
                                                    .
                                                </p>
                                                <p>
                                                    {canManageLessons
                                                        ? 'Najpierw przełóż albo odwołaj te lekcje, potem wróć do usuwania wpisu.'
                                                        : VACATION_CONFLICT_OWNER_NOTE}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            {deleteConfirmation.preview.conflictingLessons.map(
                                                (lesson) => (
                                                    <Link
                                                        key={lesson.uuid}
                                                        href={getConflictLessonHref(
                                                            schoolSlug,
                                                            lesson.studentName,
                                                        )}
                                                        className="bg-background/80 hover:bg-background block rounded-lg p-3 underline-offset-4 hover:underline"
                                                    >
                                                        <p className="font-bold">
                                                            {lesson.summary}
                                                        </p>
                                                        <p className="text-xs">
                                                            {lesson.studentName}
                                                        </p>
                                                    </Link>
                                                ),
                                            )}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-success-text flex w-full gap-3 rounded-md bg-green-600/10 p-4">
                                        <CheckCircle2
                                            className="mt-0.5 size-4 shrink-0"
                                            aria-hidden="true"
                                        />
                                        <div className="space-y-1">
                                            <p className="font-bold">
                                                Nie znaleziono lekcji zależnych
                                                od tego wpisu.
                                            </p>
                                            <p>
                                                Po potwierdzeniu usuniemy tylko
                                                wskazany wpis albo zakres, bez
                                                nadpisywania pozostałych
                                                wyjątków.
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                }
                cancelLabel="Wróć"
                confirmLabel={
                    deleteConfirmation &&
                    !deleteConfirmation.preview.hasLessonConflicts && (
                        <>
                            {!pending && <Trash2 className="size-4" />}
                            {deleteConfirmation.label}
                        </>
                    )
                }
                onConfirm={confirmDelete}
                pending={pending}
            />
        </>
    );
};
