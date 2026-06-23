'use client';

import { useActionState, useEffect, useMemo, useRef, useState } from 'react';

import {
    AlertTriangle,
    CalendarPlus,
    CheckCircle2,
    Copy,
    Plus,
    Trash2,
} from 'lucide-react';

import { DatePicker, type DateRangeValue } from '@/components/date-picker';
import { TimeInput } from '@/components/inputs/TimeInput';
import { SingleSelect } from '@/components/select';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { useFormStateToast } from '@/hooks/useFormStateToast';

import { cn } from '@/lib/cn';

import { formatCountPl } from '@/utils/pluralizePl';

import type { SchoolCalendarInstructor } from '../../lib/calendar-schemas';
import {
    commitGeneratedBookableSlotsAction,
    generateBookableSlotsPreviewAction,
    type BookableSlotGenerationCommitState,
    type BookableSlotGenerationPreviewState,
} from '../lib/actions';
import {
    buildNextBookableSlotDraft,
    calculateBookableSlotDraftEndTime,
    copyBookableSlotDraftToNextDay,
    duplicateBookableSlotDraft,
    flattenBookableSlotGenerationPreview,
    getBookableSlotDraftGapWarnings,
    getBookableSlotGenerationSlotLabel,
    groupBookableSlotDraftsByDate,
    sortBookableSlotDraftsChronologically,
    validateBookableSlotDrafts,
    type BookableSlotDraft,
} from '../lib/bookable-slot-generation';
import { bookableSlotDurationOptions } from './bookable-slot-duration';
import {
    getCalendarInstructorName,
    getCalendarInstructorPreferredLessonDuration,
} from './calendar-instructor-context';

interface BookableSlotGenerationDialogProps {
    schoolUuid: string;
    selectedInstructorUuid?: string;
    selectedDateFrom: string;
    selectedDateTo: string;
    instructors: SchoolCalendarInstructor[];
}

const previewInitialState: BookableSlotGenerationPreviewState = {
    success: false,
};

const commitInitialState: BookableSlotGenerationCommitState = {
    success: false,
};

const formatBookableSlotCount = (count: number) =>
    formatCountPl(count, {
        one: 'slot',
        few: 'sloty',
        many: 'slotów',
    });

const formatProposalCount = (count: number) =>
    formatCountPl(count, {
        one: 'propozycja',
        few: 'propozycje',
        many: 'propozycji',
    });

const formatDeletedFreeSlotCount = (count: number) =>
    formatCountPl(count, {
        one: 'wolny slot',
        few: 'wolne sloty',
        many: 'wolnych slotów',
    });

const addDraftIds = (slots: BookableSlotDraft[]) =>
    slots.map((slot, index) => ({ ...slot, id: `${slot.id}-${index}` }));

const buildCommitPayload = (
    drafts: readonly BookableSlotDraft[],
    existingSlotUuidsToDelete: readonly string[],
) =>
    JSON.stringify({
        existingSlotUuidsToDelete,
        slots: sortBookableSlotDraftsChronologically(drafts).map((slot) => ({
            date: slot.date,
            startTime: slot.startTime,
            endTime: slot.endTime,
            durationMinutes: Number(slot.durationMinutes),
        })),
    });

export const BookableSlotGenerationDialog = ({
    schoolUuid,
    selectedInstructorUuid,
    selectedDateFrom,
    selectedDateTo,
    instructors,
}: BookableSlotGenerationDialogProps) => {
    const [open, setOpen] = useState(false);
    const selectedInstructorPreferredDuration = useMemo(
        () =>
            getCalendarInstructorPreferredLessonDuration(
                instructors,
                selectedInstructorUuid,
            ),
        [instructors, selectedInstructorUuid],
    );
    const [dateFrom, setDateFrom] = useState(selectedDateFrom);
    const [dateTo, setDateTo] = useState(selectedDateTo);
    const [preferredDurationMinutes, setPreferredDurationMinutes] = useState(
        selectedInstructorPreferredDuration,
    );
    const [replaceExistingFreeSlots, setReplaceExistingFreeSlots] =
        useState(false);
    const [draftSlots, setDraftSlots] = useState<BookableSlotDraft[]>([]);
    const [hasVisiblePreview, setHasVisiblePreview] = useState(false);
    const [commitErrorNotice, setCommitErrorNotice] = useState<{
        message: string;
        description?: string;
    } | null>(null);
    const draftIdCounterRef = useRef(0);
    const [previewState, previewAction, previewPending] = useActionState(
        generateBookableSlotsPreviewAction,
        previewInitialState,
    );
    const [commitState, commitAction, commitPending] = useActionState(
        commitGeneratedBookableSlotsAction,
        commitInitialState,
    );

    useFormStateToast(previewState, { showSuccessToast: false });
    useFormStateToast(commitState, {
        showErrorToast: false,
        onSuccess: () => {
            setOpen(false);
            setDraftSlots([]);
            setHasVisiblePreview(false);
            setCommitErrorNotice(null);
        },
        onError: (state) => {
            setCommitErrorNotice({
                message:
                    state.message ??
                    'Nie udało się zapisać wygenerowanych slotów.',
                description: state.description,
            });
        },
    });

    useEffect(() => {
        if (!open) return;
        setDateFrom(selectedDateFrom);
        setDateTo(selectedDateTo);
        setPreferredDurationMinutes(selectedInstructorPreferredDuration);
        setHasVisiblePreview(false);
        setDraftSlots([]);
        setCommitErrorNotice(null);
    }, [
        open,
        selectedDateFrom,
        selectedDateTo,
        selectedInstructorPreferredDuration,
    ]);

    useEffect(() => {
        if (!previewState.preview) return;
        setHasVisiblePreview(true);
        setDraftSlots(
            addDraftIds(
                flattenBookableSlotGenerationPreview(previewState.preview),
            ),
        );
    }, [previewState.preview]);

    const instructorName = getCalendarInstructorName(
        instructors,
        selectedInstructorUuid,
    );
    const hasInstructorContext = Boolean(
        selectedInstructorUuid && instructorName,
    );
    const draftGroups = useMemo(
        () => groupBookableSlotDraftsByDate(draftSlots),
        [draftSlots],
    );
    const visiblePreview = hasVisiblePreview ? previewState.preview : undefined;
    const draftValidation = useMemo(
        () => validateBookableSlotDrafts(draftSlots),
        [draftSlots],
    );
    const invalidDraftSlotIds = useMemo(
        () =>
            new Set(
                draftValidation.issues
                    .map((issue) => issue.slotId)
                    .filter((slotId): slotId is string => Boolean(slotId)),
            ),
        [draftValidation.issues],
    );
    const draftGapWarnings = useMemo(
        () => getBookableSlotDraftGapWarnings(draftSlots),
        [draftSlots],
    );
    const existingSlotUuidsToDelete =
        visiblePreview?.existingSlotUuidsToDelete ?? [];
    const commitPayload = buildCommitPayload(
        draftSlots,
        existingSlotUuidsToDelete,
    );

    const clearPreviewDraft = () => {
        setHasVisiblePreview(false);
        setDraftSlots([]);
        setCommitErrorNotice(null);
    };

    const updateDateRange = (value: DateRangeValue) => {
        setDateFrom(value.from ?? '');
        setDateTo(value.to ?? '');
        clearPreviewDraft();
    };

    const updatePreferredDurationMinutes = (value: string) => {
        setPreferredDurationMinutes(value);
        clearPreviewDraft();
    };

    const updateReplaceExistingFreeSlots = (value: boolean) => {
        setReplaceExistingFreeSlots(value);
        clearPreviewDraft();
    };

    const updateDraftSlot = (
        id: string,
        patch: Partial<Omit<BookableSlotDraft, 'id'>>,
    ) => {
        setCommitErrorNotice(null);
        setDraftSlots((slots) =>
            slots.map((slot) =>
                slot.id === id ? { ...slot, ...patch } : slot,
            ),
        );
    };

    const updateDraftSlotStartTime = (slot: BookableSlotDraft, value: string) => {
        const nextEndTime = calculateBookableSlotDraftEndTime(
            value,
            slot.durationMinutes,
        );

        updateDraftSlot(slot.id, {
            startTime: value,
            ...(nextEndTime ? { endTime: nextEndTime } : {}),
        });
    };

    const updateDraftSlotDuration = (slot: BookableSlotDraft, value: string) => {
        const nextEndTime = calculateBookableSlotDraftEndTime(
            slot.startTime,
            value,
        );

        updateDraftSlot(slot.id, {
            durationMinutes: value,
            ...(nextEndTime ? { endTime: nextEndTime } : {}),
        });
    };

    const buildDraftId = (prefix: string) => {
        draftIdCounterRef.current += 1;
        return `${prefix}-${draftIdCounterRef.current}`;
    };

    const insertDraftAfterSlot = (
        sourceSlotId: string,
        draft: BookableSlotDraft,
    ) => {
        setDraftSlots((slots) =>
            slots.flatMap((slot) =>
                slot.id === sourceSlotId ? [slot, draft] : [slot],
            ),
        );
    };

    const addDraftSlot = () => {
        setCommitErrorNotice(null);
        const id = buildDraftId('manual');

        setDraftSlots((slots) => [
            ...slots,
            buildNextBookableSlotDraft(slots, {
                id,
                fallbackDate: visiblePreview?.dateFrom ?? dateFrom,
                preferredDurationMinutes,
            }),
        ]);
    };

    const duplicateDraftSlot = (slot: BookableSlotDraft) => {
        setCommitErrorNotice(null);
        insertDraftAfterSlot(
            slot.id,
            duplicateBookableSlotDraft(slot, { id: buildDraftId('copy') }),
        );
    };

    const copyDraftSlotToNextDay = (slot: BookableSlotDraft) => {
        setCommitErrorNotice(null);
        insertDraftAfterSlot(
            slot.id,
            copyBookableSlotDraftToNextDay(slot, {
                id: buildDraftId('next-day'),
            }),
        );
    };

    const removeDraftSlot = (id: string) => {
        setCommitErrorNotice(null);
        setDraftSlots((slots) => slots.filter((slot) => slot.id !== id));
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(true)}
                disabled={!hasInstructorContext}
            >
                <CalendarPlus className="size-4" aria-hidden="true" />
                Wygeneruj sloty
            </Button>

            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
                <DialogHeader>
                    <DialogTitle>Wygeneruj sloty rezerwacyjne</DialogTitle>
                    <DialogDescription>
                        Wygeneruj propozycję slotów dla wybranego zakresu
                        dat, sprawdź ją i zapisz dopiero po ewentualnych
                        zmianach.
                    </DialogDescription>
                </DialogHeader>

                {hasInstructorContext ? (
                    <div className="grid gap-5">
                        <div className="bg-muted/40 rounded-2xl border px-4 py-3 text-sm">
                            <p className="font-bold">Instruktor</p>
                            <p>{instructorName}</p>
                            <p className="text-muted-foreground">
                                Generator pracuje na instruktorze aktualnie
                                wybranym w filtrze kalendarza. Domyślna długość
                                podpowiada preferencję instruktora:{' '}
                                {selectedInstructorPreferredDuration} min.
                            </p>
                        </div>

                        <form
                            action={previewAction}
                            className="grid gap-4"
                            onSubmit={() => {
                                setHasVisiblePreview(false);
                                setDraftSlots([]);
                                setCommitErrorNotice(null);
                            }}
                        >
                            <input
                                type="hidden"
                                name="schoolUuid"
                                value={schoolUuid}
                            />
                            <input
                                type="hidden"
                                name="instructorUuid"
                                value={selectedInstructorUuid}
                            />
                            <input
                                type="hidden"
                                name="preferredDurationMinutes"
                                value={preferredDurationMinutes}
                            />
                            <input
                                type="hidden"
                                name="replaceExistingFreeSlots"
                                value={String(replaceExistingFreeSlots)}
                            />

                            <div className="grid gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] md:items-end">
                                <div className="grid gap-2">
                                    <Label htmlFor="bookable-slot-generation-date-range">
                                        Zakres dat
                                    </Label>
                                    <DatePicker
                                        id="bookable-slot-generation-date-range"
                                        mode="range"
                                        value={{ from: dateFrom, to: dateTo }}
                                        onValueChange={updateDateRange}
                                        names={{
                                            from: 'dateFrom',
                                            to: 'dateTo',
                                        }}
                                        triggerClassName="w-full"
                                        required
                                    />
                                </div>

                                <SingleSelect
                                    label="Najczęstsza długość zajęć"
                                    value={preferredDurationMinutes}
                                    onValueChange={
                                        updatePreferredDurationMinutes
                                    }
                                    options={bookableSlotDurationOptions}
                                    showClearOption={false}
                                />

                                <Button type="submit" disabled={previewPending}>
                                    {previewPending
                                        ? 'Generuję...'
                                        : 'Wygeneruj podgląd'}
                                </Button>
                            </div>

                            <div className="flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm">
                                <Checkbox
                                    id="bookable-slot-generation-replace"
                                    checked={replaceExistingFreeSlots}
                                    onCheckedChange={(checked) =>
                                        updateReplaceExistingFreeSlots(
                                            checked === true,
                                        )
                                    }
                                />
                                <Label
                                    htmlFor="bookable-slot-generation-replace"
                                    className="grid gap-1 font-normal"
                                >
                                    <span className="font-bold">
                                        Zastąp wolne istniejące sloty w tym
                                        zakresie
                                    </span>
                                    <span className="text-muted-foreground">
                                        Wolne sloty zostaną usunięte przy
                                        zapisie, żeby nie zostawiać szumu w
                                        kalendarzu. Zajęte sloty nie zostaną
                                        ruszone.
                                    </span>
                                </Label>
                            </div>
                        </form>

                        {hasVisiblePreview && previewState.message ? (
                            <p
                                className="text-muted-foreground text-sm"
                                aria-live="polite"
                            >
                                {previewState.message}
                            </p>
                        ) : null}

                        {visiblePreview ? (
                            <form action={commitAction} className="grid gap-4">
                                <input
                                    type="hidden"
                                    name="schoolUuid"
                                    value={schoolUuid}
                                />
                                <input
                                    type="hidden"
                                    name="instructorUuid"
                                    value={selectedInstructorUuid}
                                />
                                <input
                                    type="hidden"
                                    name="payload"
                                    value={commitPayload}
                                />

                                <div className="rounded-2xl border p-4">
                                    <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                                        <div>
                                            <h3 className="font-bold">
                                                Proponowane sloty
                                            </h3>
                                            <p className="text-muted-foreground text-sm">
                                                Możesz dodać slot ręcznie, usunąć
                                                propozycję albo zmienić datę,
                                                godziny i długość przed zapisem.
                                            </p>
                                        </div>
                                        <div className="grid gap-2 md:justify-items-end">
                                            <p className="text-muted-foreground text-sm md:text-right">
                                                {formatProposalCount(
                                                    draftSlots.length,
                                                )}
                                                {existingSlotUuidsToDelete.length
                                                    ? ` · ${formatDeletedFreeSlotCount(
                                                          existingSlotUuidsToDelete.length,
                                                      )} do usunięcia`
                                                    : ''}
                                            </p>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={addDraftSlot}
                                            >
                                                <Plus
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                                Dodaj slot
                                            </Button>
                                        </div>
                                    </div>

                                    {draftSlots.length === 0 ? (
                                        <div className="mt-4 rounded-2xl border border-dashed px-4 py-6 text-sm text-muted-foreground">
                                            Lista propozycji jest pusta. Dodaj
                                            slot ręcznie albo wygeneruj podgląd
                                            ponownie z innymi ustawieniami.
                                        </div>
                                    ) : (
                                        <div className="mt-4 grid gap-4">
                                            {draftGroups.map((group) => (
                                                <section
                                                    key={group.date}
                                                    className="overflow-hidden rounded-2xl border"
                                                >
                                                    <div className="bg-muted/40 flex flex-col gap-1 border-b px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                                                        <h4 className="font-bold">
                                                            {group.date}
                                                        </h4>
                                                        <p className="text-muted-foreground text-sm">
                                                            {formatBookableSlotCount(
                                                                group.slots
                                                                    .length,
                                                            )}
                                                        </p>
                                                    </div>

                                                    <div className="grid gap-3 p-3">
                                                        {group.slots.map(
                                                            (slot) => (
                                                                <div
                                                                    key={
                                                                        slot.id
                                                                    }
                                                                    className={cn(
                                                                        'grid gap-3 rounded-2xl border p-3 md:grid-cols-[1.1fr_1fr_1fr_1fr_minmax(0,1.2fr)] md:items-end',
                                                                        invalidDraftSlotIds.has(
                                                                            slot.id,
                                                                        )
                                                                            ? 'border-destructive/50 bg-destructive/5'
                                                                            : 'bg-background',
                                                                    )}
                                                                >
                                                                    <div className="grid gap-2">
                                                                        <Label
                                                                            htmlFor={`slot-date-${slot.id}`}
                                                                        >
                                                                            Dzień
                                                                        </Label>
                                                                        <DatePicker
                                                                            id={`slot-date-${slot.id}`}
                                                                            value={
                                                                                slot.date
                                                                            }
                                                                            onValueChange={(
                                                                                date,
                                                                            ) =>
                                                                                updateDraftSlot(
                                                                                    slot.id,
                                                                                    {
                                                                                        date,
                                                                                    },
                                                                                )
                                                                            }
                                                                            triggerClassName="w-full"
                                                                        />
                                                                    </div>

                                                                    <div className="grid gap-2">
                                                                        <Label
                                                                            htmlFor={`slot-start-${slot.id}`}
                                                                        >
                                                                            Od
                                                                        </Label>
                                                                        <TimeInput
                                                                            id={`slot-start-${slot.id}`}
                                                                            value={
                                                                                slot.startTime
                                                                            }
                                                                            onChange={(
                                                                                event,
                                                                            ) =>
                                                                                updateDraftSlotStartTime(
                                                                                    slot,
                                                                                    event
                                                                                        .target
                                                                                        .value,
                                                                                )
                                                                            }
                                                                        />
                                                                    </div>

                                                                    <div className="grid gap-2">
                                                                        <Label
                                                                            htmlFor={`slot-end-${slot.id}`}
                                                                        >
                                                                            Do
                                                                        </Label>
                                                                        <TimeInput
                                                                            id={`slot-end-${slot.id}`}
                                                                            value={
                                                                                slot.endTime
                                                                            }
                                                                            onChange={(
                                                                                event,
                                                                            ) =>
                                                                                updateDraftSlot(
                                                                                    slot.id,
                                                                                    {
                                                                                        endTime:
                                                                                            event
                                                                                                .target
                                                                                                .value,
                                                                                    },
                                                                                )
                                                                            }
                                                                        />
                                                                    </div>

                                                                    <SingleSelect
                                                                        label="Długość"
                                                                        value={
                                                                            slot.durationMinutes
                                                                        }
                                                                        onValueChange={(
                                                                            value: string,
                                                                        ) =>
                                                                            updateDraftSlotDuration(
                                                                                slot,
                                                                                value,
                                                                            )
                                                                        }
                                                                        options={
                                                                            bookableSlotDurationOptions
                                                                        }
                                                                        showClearOption={
                                                                            false
                                                                        }
                                                                    />

                                                                    <div className="flex flex-wrap gap-2 md:justify-end">
                                                                        <Button
                                                                            type="button"
                                                                            variant="outline"
                                                                            size="sm"
                                                                            onClick={() =>
                                                                                duplicateDraftSlot(
                                                                                    slot,
                                                                                )
                                                                            }
                                                                            aria-label={`Duplikuj slot ${getBookableSlotGenerationSlotLabel(
                                                                                slot,
                                                                            )}`}
                                                                        >
                                                                            <Copy
                                                                                className="size-4"
                                                                                aria-hidden="true"
                                                                            />
                                                                            Duplikuj
                                                                        </Button>
                                                                        <Button
                                                                            type="button"
                                                                            variant="outline"
                                                                            size="sm"
                                                                            onClick={() =>
                                                                                copyDraftSlotToNextDay(
                                                                                    slot,
                                                                                )
                                                                            }
                                                                            aria-label={`Skopiuj slot ${getBookableSlotGenerationSlotLabel(
                                                                                slot,
                                                                            )} na kolejny dzień`}
                                                                        >
                                                                            <CalendarPlus
                                                                                className="size-4"
                                                                                aria-hidden="true"
                                                                            />
                                                                            +1 dzień
                                                                        </Button>
                                                                        <Button
                                                                            type="button"
                                                                            variant="ghost"
                                                                            size="sm"
                                                                            onClick={() =>
                                                                                removeDraftSlot(
                                                                                    slot.id,
                                                                                )
                                                                            }
                                                                            aria-label={`Usuń slot ${getBookableSlotGenerationSlotLabel(
                                                                                slot,
                                                                            )}`}
                                                                        >
                                                                            <Trash2
                                                                                className="size-4"
                                                                                aria-hidden="true"
                                                                            />
                                                                            Usuń
                                                                        </Button>
                                                                    </div>
                                                                </div>
                                                            ),
                                                        )}
                                                    </div>
                                                </section>
                                            ))}
                                        </div>
                                    )}

                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="bookable-slot-generation-note">
                                        Notatka dla slotów
                                    </Label>
                                    <Input
                                        id="bookable-slot-generation-note"
                                        name="note"
                                        placeholder="np. automatycznie wygenerowany tydzień"
                                    />
                                </div>

                                <div className="grid gap-3">
                                    {commitErrorNotice ? (
                                        <div
                                            className="border-destructive/30 bg-destructive/5 text-destructive rounded-2xl border px-4 py-3 text-sm"
                                            aria-live="polite"
                                        >
                                            <div className="flex items-start gap-2">
                                                <AlertTriangle
                                                    className="mt-0.5 size-4 shrink-0"
                                                    aria-hidden="true"
                                                />
                                                <div className="grid gap-1">
                                                    <p className="font-bold">
                                                        Nie udało się zapisać
                                                        slotów
                                                    </p>
                                                    <p>
                                                        {commitErrorNotice.message}
                                                    </p>
                                                    {commitErrorNotice.description ? (
                                                        <p>
                                                            {commitErrorNotice.description}
                                                        </p>
                                                    ) : null}
                                                </div>
                                            </div>
                                        </div>
                                    ) : null}

                                    {!commitErrorNotice &&
                                    !draftValidation.isValid ? (
                                        <div
                                            className="border-destructive/30 bg-destructive/5 text-destructive rounded-2xl border px-4 py-3 text-sm"
                                            aria-live="polite"
                                        >
                                            <div className="flex items-start gap-2">
                                                <AlertTriangle
                                                    className="mt-0.5 size-4 shrink-0"
                                                    aria-hidden="true"
                                                />
                                                <div className="grid gap-2">
                                                    <p className="font-bold">
                                                        Popraw propozycje przed
                                                        zapisem
                                                    </p>
                                                    <ul className="grid list-disc gap-1 pl-4">
                                                        {draftValidation.issues.map(
                                                            (issue) => (
                                                                <li
                                                                    key={`${issue.slotId ?? 'global'}-${issue.message}`}
                                                                >
                                                                    {
                                                                        issue.message
                                                                    }
                                                                </li>
                                                            ),
                                                        )}
                                                    </ul>
                                                </div>
                                            </div>
                                        </div>
                                    ) : null}

                                    {!commitErrorNotice &&
                                    draftValidation.isValid &&
                                    draftGapWarnings.length > 0 ? (
                                        <div
                                            className="rounded-2xl border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-900"
                                            aria-live="polite"
                                        >
                                            <div className="flex items-start gap-2">
                                                <AlertTriangle
                                                    className="mt-0.5 size-4 shrink-0"
                                                    aria-hidden="true"
                                                />
                                                <div className="grid gap-2">
                                                    <p className="font-bold">
                                                        Sloty są poprawne, ale
                                                        mają przerwy
                                                    </p>
                                                    <p>
                                                        Sprawdź, czy te luki są
                                                        zamierzone. Jeśli nie,
                                                        dopasuj godziny albo
                                                        długości slotów przed
                                                        zapisem.
                                                    </p>
                                                    <ul className="grid list-disc gap-1 pl-4">
                                                        {draftGapWarnings.map(
                                                            (warning) => (
                                                                <li
                                                                    key={`${warning.date}-${warning.startTime}-${warning.endTime}`}
                                                                >
                                                                    {
                                                                        warning.message
                                                                    }
                                                                </li>
                                                            ),
                                                        )}
                                                    </ul>
                                                </div>
                                            </div>
                                        </div>
                                    ) : null}

                                    {!commitErrorNotice &&
                                    draftValidation.isValid &&
                                    draftGapWarnings.length === 0 &&
                                    draftSlots.length > 0 ? (
                                        <div
                                            className="rounded-2xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900"
                                            aria-live="polite"
                                        >
                                            <div className="flex items-start gap-2">
                                                <CheckCircle2
                                                    className="mt-0.5 size-4 shrink-0"
                                                    aria-hidden="true"
                                                />
                                                <div className="grid gap-1">
                                                    <p className="font-bold">
                                                        Propozycje są gotowe do
                                                        zapisu
                                                    </p>
                                                    <p>
                                                        Sloty są ułożone
                                                        chronologicznie, nie
                                                        nachodzą na siebie i nie
                                                        mają przerw między
                                                        kolejnymi terminami w
                                                        ramach dnia.
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    ) : null}
                                </div>

                                <Button
                                    type="submit"
                                    disabled={
                                        commitPending ||
                                        draftSlots.length === 0 ||
                                        !draftValidation.isValid
                                    }
                                    className="w-full sm:w-auto"
                                >
                                    {commitPending
                                        ? 'Zapisuję...'
                                        : 'Zapisz wygenerowane sloty'}
                                </Button>
                            </form>
                        ) : null}
                    </div>
                ) : (
                    <div className="rounded-2xl border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-900">
                        Wybierz instruktora w filtrze kalendarza, żeby
                        wygenerować sloty dla jego grafiku.
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
};
