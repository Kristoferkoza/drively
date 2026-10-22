import { useEffect, useMemo, useState } from 'react';
import type { SubmitEvent } from 'react';

import type { AvailabilityDateException } from '@/lib/availability';
import { getSchoolHoursWarning } from '@/lib/availability';
import type { TimeRange } from '@/lib/time';
import { isTimeHHmm, timeToMinutes } from '@/lib/time/utils';
import type { FormState } from '@/types/form-state';

import {
    buildExtraAvailabilityDateException,
    getHoursBetween,
    getOverlappingDateExceptions,
    toPlannedDateExceptionSummary,
} from '../../moj-grafik/components/date-exceptions/date-exception-planning';
import {
    useDateExceptionPreview,
    type AvailabilityPreviewAction,
} from '../../moj-grafik/components/date-exceptions/use-date-exception-preview';
import type {
    ExtraAvailabilityConfirmation,
    ExtraAvailabilityExistingTermConflict,
    ExtraAvailabilityVacationConflict,
    SchoolWorkingHours,
} from './extra-availability-editor-helpers';
import {
    getExtraAvailabilityErrorMessage,
    getSuggestedHours,
    resolveExtraAvailabilityExceptions,
} from './extra-availability-editor-helpers';

/** The field's element id, which its error line and focus are keyed by. */
export type ExtraAvailabilityField =
    | 'extra-availability-date'
    | 'extra-availability-from'
    | 'extra-availability-to';

export const useExtraAvailabilityEditor = ({
    schoolSlug,
    exceptions,
    schoolHours,
    createAction,
    previewAction,
}: Pick<
    ExtraAvailabilityEditorProps,
    | 'schoolSlug'
    | 'exceptions'
    | 'schoolHours'
    | 'createAction'
    | 'previewAction'
>) => {
    const [date, setDate] = useState('');
    const [from, setFrom] = useState('08:00');
    const [to, setTo] = useState('16:00');
    const [note, setNote] = useState('');
    const [fieldError, setFieldError] = useState<{
        field: ExtraAvailabilityField;
        message: string;
    } | null>(null);
    const [vacationConflict, setVacationConflict] =
        useState<ExtraAvailabilityVacationConflict | null>(null);
    const [existingTermConflict, setExistingTermConflict] =
        useState<ExtraAvailabilityExistingTermConflict | null>(null);
    const {
        formRef,
        pending,
        normalizedExceptions,
        error,
        setError,
        confirmation,
        previewPending,
        hiddenExceptions,
        runPreview,
        openConfirmation,
        handleConfirm,
        closeConfirmation,
    } = useDateExceptionPreview<ExtraAvailabilityConfirmation>({
        schoolSlug,
        exceptions,
        createAction,
        previewAction,
        describeRefusal: getExtraAvailabilityErrorMessage,
        onSaved: () => {
            setDate('');
            setFrom('08:00');
            setTo('16:00');
            setNote('');
            setVacationConflict(null);
            setExistingTermConflict(null);
        },
    });

    const plannedExtraAvailability = useMemo(
        () =>
            toPlannedDateExceptionSummary(
                normalizedExceptions.filter(
                    (exception) => exception.isAvailable,
                ),
            ),
        [normalizedExceptions],
    );

    // A new object per refusal, so submitting the same mistake twice still moves focus to the field.
    // The day field's id names a group; its first date segment is what takes focus.
    useEffect(() => {
        if (!fieldError) return;
        const field = document.getElementById(fieldError.field);
        (
            field?.querySelector<HTMLElement>('[role="spinbutton"]') ?? field
        )?.focus();
    }, [fieldError]);

    const prepareSubmission = async (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError(null);
        setFieldError(null);

        // The hour columns are 10rem wide from md up, so their messages stay that short.
        if (!date) {
            setFieldError({
                field: 'extra-availability-date',
                message: 'Wybierz dzień dodatkowego terminu.',
            });
            return;
        }

        if (!isTimeHHmm(from) || !isTimeHHmm(to)) {
            setFieldError({
                field: isTimeHHmm(from)
                    ? 'extra-availability-to'
                    : 'extra-availability-from',
                message: 'Wpisz np. 08:00.',
            });
            return;
        }

        if (timeToMinutes(from) >= timeToMinutes(to)) {
            setFieldError({
                field: 'extra-availability-to',
                message: `Musi być po ${from}.`,
            });
            return;
        }

        const unavailableOverlaps = getOverlappingDateExceptions({
            exceptions: normalizedExceptions,
            date,
            from,
            to,
            isAvailable: false,
        });

        if (unavailableOverlaps.length > 0) {
            setVacationConflict({
                date,
                from,
                to,
                vacations: unavailableOverlaps,
            });
            return;
        }

        const availableOverlaps = getOverlappingDateExceptions({
            exceptions: normalizedExceptions,
            date,
            from,
            to,
            isAvailable: true,
        });

        if (availableOverlaps.length > 0) {
            setExistingTermConflict({
                date,
                from,
                to,
                existingTerms: availableOverlaps,
            });
            return;
        }

        const extraAvailabilityException = buildExtraAvailabilityDateException({
            date,
            from,
            to,
            note,
        });
        const preview = await runPreview([extraAvailabilityException]);
        if (!preview) return;

        const { exceptions: exceptionsToCreate, overlapPreview } =
            resolveExtraAvailabilityExceptions({
                preview,
                date,
                from,
                to,
                note,
                requestedException: extraAvailabilityException,
            });

        const savedRanges = exceptionsToCreate.map(({ from, to }) => ({
            from,
            to,
        }));

        const schoolHoursWarning = schoolHours
            ? getSchoolHoursWarning({
                  weekly: schoolHours.schoolAvailability,
                  exceptions: schoolHours.schoolDateExceptions,
                  date,
                  startTime: from,
                  durationMinutes: timeToMinutes(to) - timeToMinutes(from),
              })
            : null;

        openConfirmation(
            {
                date,
                requestedFrom: from,
                requestedTo: to,
                requestedHours: getHoursBetween(from, to),
                savedRanges,
                savedHours: getSuggestedHours(savedRanges),
                preview,
                overlapPreview,
                schoolHoursWarning,
            },
            exceptionsToCreate,
        );
    };

    const applySuggestedRange = (range: TimeRange) => {
        setFrom(range.from);
        setTo(range.to);
        closeConfirmation();
    };

    const clearFieldFeedback = () => {
        setVacationConflict(null);
        setExistingTermConflict(null);
        setFieldError(null);
    };

    return {
        formRef,
        pending,
        date,
        setDate,
        from,
        setFrom,
        to,
        setTo,
        note,
        setNote,
        error,
        fieldError,
        confirmation,
        previewPending,
        vacationConflict,
        setVacationConflict,
        existingTermConflict,
        setExistingTermConflict,
        normalizedExceptions,
        plannedExtraAvailability,
        hiddenExceptions,
        prepareSubmission,
        handleConfirm,
        closeConfirmation,
        applySuggestedRange,
        clearFieldFeedback,
    };
};

export interface ExtraAvailabilityEditorProps {
    schoolSlug: string;
    exceptions: AvailabilityDateException[];
    /** Null when the account cannot read them; the form still works, it skips the advisory. */
    schoolHours: SchoolWorkingHours | null;
    createAction: (state: FormState, formData: FormData) => Promise<FormState>;
    deleteAction: (state: FormState, formData: FormData) => Promise<FormState>;
    previewAction: AvailabilityPreviewAction;
    canManageLessons: boolean;
}
