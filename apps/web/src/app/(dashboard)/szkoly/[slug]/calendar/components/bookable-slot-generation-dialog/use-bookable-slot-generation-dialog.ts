'use client';

import { useActionState, useCallback, useMemo, useRef, useState } from 'react';

import type { DateRangeValue } from '@/components/date-picker';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { formatIsoDate } from '@/lib/formatters/date';

import type {
    SchoolCalendarEvent,
    SchoolCalendarInstructor,
} from '../../../lib/schemas/calendar';
import {
    commitGeneratedBookableSlotsAction,
    generateBookableSlotsPreviewAction,
    type BookableSlotGenerationCommitState,
    type BookableSlotGenerationPreviewState,
} from '../../lib/actions';
import {
    buildNextBookableSlotDraft,
    calculateBookableSlotDraftEndTime,
    copyBookableSlotDraftToNextDay,
    duplicateBookableSlotDraft,
    flattenBookableSlotGenerationPreview,
    getBookableSlotDraftAvailabilityRangesFromEvents,
    getBookableSlotDraftGapWarnings,
    groupBookableSlotDraftsByDate,
    validateBookableSlotDrafts,
    type BookableSlotDraft,
} from '../../lib/bookable-slot-generation';
import {
    getCalendarInstructorName,
    getCalendarInstructorPreferredLessonDuration,
} from '../calendar-instructor-context';
import {
    addBookableSlotDraftIds,
    buildBookableSlotGenerationCommitPayload,
    getGenerationDateRange,
    type BookableSlotCommitErrorNotice,
} from './bookable-slot-generation-dialog-utils';

interface UseBookableSlotGenerationDialogInput {
    schoolSlug: string;
    selectedInstructorUuid?: string;
    selectedDateFrom: string;
    selectedDateTo: string;
    instructors: SchoolCalendarInstructor[];
    calendarEvents: SchoolCalendarEvent[];
}

const previewInitialState: BookableSlotGenerationPreviewState = {
    success: false,
};

const commitInitialState: BookableSlotGenerationCommitState = {
    success: false,
};

export const useBookableSlotGenerationDialog = ({
    selectedInstructorUuid,
    selectedDateFrom,
    selectedDateTo,
    instructors,
    calendarEvents,
}: UseBookableSlotGenerationDialogInput) => {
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
    const [commitErrorNotice, setCommitErrorNotice] =
        useState<BookableSlotCommitErrorNotice | null>(null);
    const draftIdCounterRef = useRef(0);
    const previewActionHandler = useCallback(
        async (
            previousState: BookableSlotGenerationPreviewState,
            formData: FormData,
        ) => {
            const result = await generateBookableSlotsPreviewAction(
                previousState,
                formData,
            );

            if (result.preview) {
                setHasVisiblePreview(true);
                setDraftSlots(
                    addBookableSlotDraftIds(
                        flattenBookableSlotGenerationPreview(result.preview),
                    ),
                );
            }

            return result;
        },
        [],
    );
    const [previewState, previewAction, previewPending] = useActionState(
        previewActionHandler,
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
                    'Nie udało się zapisać wygenerowanych terminów. Spróbuj ponownie za chwilę.',
                description: state.description,
            });
        },
    });

    const setDialogOpen = useCallback(
        (nextOpen: boolean) => {
            setOpen(nextOpen);

            if (!nextOpen) return;

            const range = getGenerationDateRange(
                selectedDateFrom,
                selectedDateTo,
                formatIsoDate(new Date()),
            );
            setDateFrom(range.dateFrom);
            setDateTo(range.dateTo);
            setPreferredDurationMinutes(selectedInstructorPreferredDuration);
            setHasVisiblePreview(false);
            setDraftSlots([]);
            setCommitErrorNotice(null);
        },
        [selectedDateFrom, selectedDateTo, selectedInstructorPreferredDuration],
    );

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
    const draftAvailabilityRanges = useMemo(
        () =>
            getBookableSlotDraftAvailabilityRangesFromEvents(
                calendarEvents,
                selectedInstructorUuid,
            ),
        [calendarEvents, selectedInstructorUuid],
    );
    const draftGapWarnings = useMemo(
        () =>
            getBookableSlotDraftGapWarnings(
                draftSlots,
                draftAvailabilityRanges,
            ),
        [draftSlots, draftAvailabilityRanges],
    );
    const draftGapWarningDates = useMemo(
        () => new Set(draftGapWarnings.map((warning) => warning.date)),
        [draftGapWarnings],
    );
    const existingSlotUuidsToDelete =
        visiblePreview?.existingSlotUuidsToDelete ?? [];
    const commitPayload = buildBookableSlotGenerationCommitPayload(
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

    const updateDraftSlotStartTime = (
        slot: BookableSlotDraft,
        value: string,
    ) => {
        const nextEndTime = calculateBookableSlotDraftEndTime(
            value,
            slot.durationMinutes,
        );

        updateDraftSlot(slot.id, {
            startTime: value,
            ...(nextEndTime ? { endTime: nextEndTime } : {}),
        });
    };

    const updateDraftSlotDuration = (
        slot: BookableSlotDraft,
        value: string,
    ) => {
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

    const resetPreviewBeforeSubmit = () => {
        setHasVisiblePreview(false);
        setDraftSlots([]);
        setCommitErrorNotice(null);
    };

    return {
        open,
        setOpen: setDialogOpen,
        dateFrom,
        dateTo,
        preferredDurationMinutes,
        replaceExistingFreeSlots,
        draftSlots,
        draftGroups,
        visiblePreview,
        existingSlotUuidsToDelete,
        previewState,
        previewAction,
        previewPending,
        commitAction,
        commitPending,
        commitPayload,
        instructorName,
        hasInstructorContext,
        selectedInstructorPreferredDuration,
        draftValidation,
        invalidDraftSlotIds,
        draftGapWarnings,
        draftGapWarningDates,
        commitErrorNotice,
        updateDateRange,
        updatePreferredDurationMinutes,
        updateReplaceExistingFreeSlots,
        updateDraftSlot,
        updateDraftSlotStartTime,
        updateDraftSlotDuration,
        addDraftSlot,
        duplicateDraftSlot,
        copyDraftSlotToNextDay,
        removeDraftSlot,
        resetPreviewBeforeSubmit,
    };
};
