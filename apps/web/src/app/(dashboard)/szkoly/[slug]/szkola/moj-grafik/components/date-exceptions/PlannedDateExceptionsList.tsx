'use client';

import { startTransition, useActionState, useState } from 'react';
import { useRouter } from 'next/navigation';

import {
    AlertTriangle,
    CalendarDays,
    CheckCircle2,
    Clock3,
    Trash2,
} from 'lucide-react';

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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import type { AvailabilityChangePreview } from '@/lib/availability';
import { formatDate } from '@/lib/formatters/date';
import type { FormState } from '@/types/formState';
import { formatCountPl } from '@/utils/pluralizePl';

import type { EditableAvailabilityDateException } from './dateExceptionHelpers';
import {
    buildDateExceptionsFormData,
    removeDateExceptionsByUuid,
    type PlannedDateExceptionSummary,
} from './dateExceptionPlanning';

type AvailabilityPreviewAction = (
    formData: FormData,
) => Promise<
    | { success: true; preview: AvailabilityChangePreview }
    | { success: false; message: string }
>;

interface PlannedDateExceptionsListProps {
    title: string;
    description?: string;
    emptyMessage: string;
    exceptions: PlannedDateExceptionSummary[];
    badgeLabel: string;
    schoolSlug?: string;
    deleteAction?: (state: FormState, formData: FormData) => Promise<FormState>;
    previewAction?: AvailabilityPreviewAction;
    allDateExceptions?: EditableAvailabilityDateException[];
    summaryLabel?: (itemsCount: number) => string;
    singleDeleteLabel?: string;
    rangeDeleteLabel?: (daysCount: number) => string;
}

interface DeleteConfirmation {
    exception: PlannedDateExceptionSummary;
    label: string;
    preview: AvailabilityChangePreview;
}

const initialState: FormState = {
    success: false,
};

const getExceptionDateLabel = (exception: PlannedDateExceptionSummary) => {
    if (!exception.dateTo || exception.dateTo === exception.date) {
        return formatDate(exception.date, { long: true });
    }

    return `${formatDate(exception.date, { long: true })} - ${formatDate(
        exception.dateTo,
        { long: true },
    )}`;
};

const getExceptionTimeLabel = (exception: PlannedDateExceptionSummary) => {
    if (exception.from === '00:00' && exception.to === '23:59') {
        return 'Cały dzień';
    }

    return `${exception.from} - ${exception.to}`;
};

const getDefaultSummaryLabel = (itemsCount: number) =>
    formatCountPl(itemsCount, { one: 'wpis', few: 'wpisy', many: 'wpisów' });

const getDeleteLabel = ({
    exception,
    singleDeleteLabel,
    rangeDeleteLabel,
}: {
    exception: PlannedDateExceptionSummary;
    singleDeleteLabel?: string;
    rangeDeleteLabel?: (daysCount: number) => string;
}) => {
    if (exception.daysCount > 1) {
        return rangeDeleteLabel
            ? rangeDeleteLabel(exception.daysCount)
            : `Usuń ${exception.daysCount} dni`;
    }

    return singleDeleteLabel ?? 'Usuń wpis';
};

const getExceptionKey = (
    exception: PlannedDateExceptionSummary,
    index: number,
) =>
    exception.uuids.join('|') ||
    `${exception.date}-${exception.dateTo ?? ''}-${exception.from}-${exception.to}-${index}`;

const buildDeleteFormData = (
    schoolSlug: string,
    exceptionUuids: string[],
): FormData => {
    const formData = new FormData();
    formData.set('schoolSlug', schoolSlug);
    exceptionUuids.forEach((uuid) => formData.append('exceptionUuids', uuid));

    return formData;
};

export const PlannedDateExceptionsList = ({
    title,
    description,
    emptyMessage,
    exceptions,
    badgeLabel,
    schoolSlug,
    deleteAction,
    previewAction,
    allDateExceptions,
    summaryLabel,
    singleDeleteLabel,
    rangeDeleteLabel,
}: PlannedDateExceptionsListProps) => {
    const router = useRouter();
    const [state, formAction, pending] = useActionState(
        deleteAction ?? (async () => initialState),
        initialState,
    );
    const [previewPendingKey, setPreviewPendingKey] = useState<string | null>(
        null,
    );
    const [previewError, setPreviewError] = useState<string | null>(null);
    const [deleteConfirmation, setDeleteConfirmation] =
        useState<DeleteConfirmation | null>(null);
    const canDelete = Boolean(deleteAction && schoolSlug);
    const shouldPreviewDelete = Boolean(
        previewAction && schoolSlug && allDateExceptions,
    );

    useFormStateToast(state, {
        onSuccess: () => {
            setDeleteConfirmation(null);
            router.refresh();
        },
    });

    const prepareDelete = async (
        exception: PlannedDateExceptionSummary,
        key: string,
    ) => {
        if (!schoolSlug || !previewAction || !allDateExceptions) return;

        setPreviewError(null);
        setPreviewPendingKey(key);

        const previewResult = await previewAction(
            buildDateExceptionsFormData(
                schoolSlug,
                removeDateExceptionsByUuid(allDateExceptions, exception.uuids),
            ),
        );

        setPreviewPendingKey(null);

        if (!previewResult.success) {
            setPreviewError(previewResult.message);
            return;
        }

        setDeleteConfirmation({
            exception,
            label: getDeleteLabel({
                exception,
                singleDeleteLabel,
                rangeDeleteLabel,
            }),
            preview: previewResult.preview,
        });
    };

    const confirmDelete = () => {
        if (!schoolSlug || !deleteConfirmation) return;

        const formData = buildDeleteFormData(
            schoolSlug,
            deleteConfirmation.exception.uuids,
        );

        startTransition(() => {
            formAction(formData);
        });
    };

    return (
        <>
            <Card>
                <CardHeader>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="space-y-1">
                            <CardTitle>{title}</CardTitle>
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
                        <div className="bg-destructive/10 text-destructive rounded-xl p-4 text-sm font-bold">
                            {previewError}
                        </div>
                    )}

                    {exceptions.length === 0 ? (
                        <div className="bg-muted/30 text-muted-foreground rounded-xl border border-dashed p-5 text-sm">
                            {emptyMessage}
                        </div>
                    ) : (
                        <ul className="divide-y overflow-hidden rounded-xl border">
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
                                                    <span className="truncate">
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
                                                        · {exception.daysCount}{' '}
                                                        dni kalendarzowych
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
                                                    disabled={deleteDisabled}
                                                    onClick={() => {
                                                        void prepareDelete(
                                                            exception,
                                                            exceptionKey,
                                                        );
                                                    }}
                                                >
                                                    {deletePending ? (
                                                        <Spinner />
                                                    ) : (
                                                        <Trash2
                                                            className="size-4 shrink-0"
                                                            aria-hidden="true"
                                                        />
                                                    )}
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
                                                        disabled={pending}
                                                    >
                                                        {pending ? (
                                                            <Spinner />
                                                        ) : (
                                                            <Trash2
                                                                className="size-4 shrink-0"
                                                                aria-hidden="true"
                                                            />
                                                        )}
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

            <AlertDialog
                open={deleteConfirmation !== null}
                onOpenChange={(open) => {
                    if (open) return;
                    setDeleteConfirmation(null);
                }}
            >
                <AlertDialogContent className="max-h-[calc(100vh-2rem)] overflow-hidden sm:max-w-2xl">
                    <AlertDialogHeader className="min-h-0 justify-items-stretch text-left">
                        <AlertDialogTitle>
                            Potwierdzić usunięcie?
                        </AlertDialogTitle>
                        <AlertDialogDescription asChild>
                            <div className="max-h-[calc(100vh-12rem)] w-full space-y-4 overflow-y-auto pr-1 text-left text-sm">
                                {deleteConfirmation && (
                                    <>
                                        <div className="w-full rounded-xl border p-4">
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
                                                    ` · ${formatCountPl(
                                                        deleteConfirmation
                                                            .exception
                                                            .daysCount,
                                                        {
                                                            one: 'dzień kalendarzowy',
                                                            few: 'dni kalendarzowe',
                                                            many: 'dni kalendarzowych',
                                                        },
                                                    )}`}
                                            </p>
                                        </div>

                                        {deleteConfirmation.preview
                                            .hasLessonConflicts ? (
                                            <div className="bg-destructive/10 text-destructive w-full space-y-3 rounded-xl p-4">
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
                                                            Najpierw przełóż
                                                            albo odwołaj te
                                                            lekcje, potem wróć
                                                            do usuwania wpisu.
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="space-y-2">
                                                    {deleteConfirmation.preview.conflictingLessons.map(
                                                        (lesson) => (
                                                            <div
                                                                key={
                                                                    lesson.uuid
                                                                }
                                                                className="bg-background/80 rounded-lg p-3"
                                                            >
                                                                <p className="font-bold">
                                                                    {
                                                                        lesson.summary
                                                                    }
                                                                </p>
                                                                <p className="text-xs">
                                                                    {
                                                                        lesson.studentName
                                                                    }
                                                                </p>
                                                            </div>
                                                        ),
                                                    )}
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="text-success-text flex w-full gap-3 rounded-xl bg-green-600/10 p-4">
                                                <CheckCircle2
                                                    className="mt-0.5 size-4 shrink-0"
                                                    aria-hidden="true"
                                                />
                                                <div className="space-y-1">
                                                    <p className="font-bold">
                                                        Nie znaleziono lekcji
                                                        zależnych od tego wpisu.
                                                    </p>
                                                    <p>
                                                        Po potwierdzeniu
                                                        usuniemy tylko wskazany
                                                        wpis albo zakres, bez
                                                        nadpisywania pozostałych
                                                        wyjątków.
                                                    </p>
                                                </div>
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
                        {deleteConfirmation &&
                            !deleteConfirmation.preview.hasLessonConflicts && (
                                <AlertDialogAction
                                    onClick={confirmDelete}
                                    disabled={pending}
                                >
                                    {pending ? (
                                        <Spinner />
                                    ) : (
                                        <Trash2 className="size-4" />
                                    )}
                                    {deleteConfirmation.label}
                                </AlertDialogAction>
                            )}
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
};
