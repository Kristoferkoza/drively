'use client';

import { useEffect, useMemo, useState } from 'react';
import type { SubmitEvent } from 'react';

import { CalendarOff } from 'lucide-react';

import { FieldErrorMessage } from '@/components/FieldErrorMessage';
import { DatePicker, type DateRangeValue } from '@/components/date-picker';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import type { AvailabilityDateException } from '@/lib/availability';
import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';
import type { WeeklyAvailability } from '@/lib/time';
import type { FormState } from '@/types/form-state';
import { formatDaysPl } from '@/utils/pluralize-pl';

import { DateExceptionsHiddenFields } from '../../moj-grafik/components/date-exceptions/DateExceptionsHiddenFields';
import { PlannedDateExceptionsList } from '../../moj-grafik/components/date-exceptions/PlannedDateExceptionsList';
import {
    buildVacationDateExceptions,
    getDateRange,
    getDateRangeLabel,
    getWorkingDatesInRange,
    toGroupedVacationDateExceptionSummary,
} from '../../moj-grafik/components/date-exceptions/date-exception-planning';
import {
    useDateExceptionPreview,
    type AvailabilityPreviewAction,
} from '../../moj-grafik/components/date-exceptions/use-date-exception-preview';
import { VacationLeaveConfirmationDialog } from './VacationLeaveConfirmationDialog';
import type { VacationConfirmation } from './vacation-leave-editor-helpers';
import { getVacationSummaryLabel } from './vacation-leave-editor-helpers';

interface VacationLeaveEditorProps {
    schoolSlug: string;
    exceptions: AvailabilityDateException[];
    weeklyAvailability: WeeklyAvailability;
    schedulingOptions: LessonSchedulingOptions | null;
    createAction: (state: FormState, formData: FormData) => Promise<FormState>;
    deleteAction: (state: FormState, formData: FormData) => Promise<FormState>;
    previewAction: AvailabilityPreviewAction;
    canManageLessons: boolean;
}

const RANGE_ID = 'vacation-date-range';
const RANGE_ERROR_ID = 'vacation-date-range-error';

export const VacationLeaveEditor = ({
    schoolSlug,
    exceptions,
    weeklyAvailability,
    schedulingOptions,
    createAction,
    deleteAction,
    previewAction,
    canManageLessons,
}: VacationLeaveEditorProps) => {
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [note, setNote] = useState('');
    const [rangeError, setRangeError] = useState<{ message: string } | null>(
        null,
    );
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
    } = useDateExceptionPreview<VacationConfirmation>({
        schoolSlug,
        exceptions,
        createAction,
        previewAction,
        onSaved: () => {
            setStartDate('');
            setEndDate('');
            setNote('');
        },
    });

    const plannedVacations = useMemo(
        () =>
            toGroupedVacationDateExceptionSummary(
                normalizedExceptions.filter(
                    (exception) => !exception.isAvailable,
                ),
            ),
        [normalizedExceptions],
    );

    const handleVacationRangeChange = (range: DateRangeValue) => {
        setStartDate(range.from ?? '');
        setEndDate(range.to ?? '');
        setRangeError(null);
    };

    // A new object per refusal, so submitting the same mistake twice still moves focus to the field.
    useEffect(() => {
        if (rangeError) document.getElementById(RANGE_ID)?.focus();
    }, [rangeError]);

    const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError(null);
        setRangeError(null);

        // Both messages fit one line at 390 px, the height reserved under the field.
        if (!startDate || !endDate) {
            setRangeError({
                message: 'Wybierz pierwszy i ostatni dzień urlopu.',
            });
            return;
        }

        const vacationDates = getDateRange(startDate, endDate);
        if (vacationDates.length === 0) {
            setRangeError({ message: 'Urlop może trwać najwyżej 366 dni.' });
            return;
        }

        const vacationExceptions = buildVacationDateExceptions(
            vacationDates,
            note,
        );
        const skippedWorkingDates = getWorkingDatesInRange(
            weeklyAvailability,
            vacationDates,
        );

        const preview = await runPreview(vacationExceptions);
        if (!preview) return;

        openConfirmation(
            {
                rangeLabel: getDateRangeLabel(startDate, endDate),
                calendarDaysCount: vacationDates.length,
                skippedWorkingDaysCount: skippedWorkingDates.length,
                skippedWorkingDates,
                preview,
            },
            vacationExceptions,
        );
    };

    return (
        <div className="space-y-4">
            <Card>
                <CardHeader>
                    <CardTitle as="h4">Zaplanuj urlop</CardTitle>
                    <CardDescription>
                        Wybierz dni, w których instruktor nie prowadzi zajęć.
                        Kolejne całodniowe wpisy z tym samym opisem pokażemy
                        jako jeden zakres.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form
                        method="post"
                        ref={formRef}
                        className="space-y-4"
                        onSubmit={handleSubmit}
                    >
                        <input
                            type="hidden"
                            name="schoolSlug"
                            value={schoolSlug}
                        />
                        <DateExceptionsHiddenFields
                            exceptions={hiddenExceptions}
                        />

                        <div className="space-y-2">
                            <Label htmlFor={RANGE_ID}>Zakres urlopu</Label>
                            <DatePicker
                                id={RANGE_ID}
                                mode="range"
                                value={{ from: startDate, to: endDate }}
                                onValueChange={handleVacationRangeChange}
                                placeholder="Wybierz zakres dat"
                                required
                                aria-invalid={rangeError ? true : undefined}
                                aria-describedby={
                                    rangeError ? RANGE_ERROR_ID : undefined
                                }
                            />
                            <FieldErrorMessage
                                id={RANGE_ERROR_ID}
                                message={rangeError?.message}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="vacation-note">Opis</Label>
                            <Textarea
                                id="vacation-note"
                                value={note}
                                onChange={(event) =>
                                    setNote(event.target.value)
                                }
                                placeholder="Np. urlop wypoczynkowy, sprawy prywatne"
                            />
                        </div>

                        {error && (
                            <p className="text-danger-text text-sm font-bold">
                                {error}
                            </p>
                        )}

                        <Button
                            type="submit"
                            className="w-full sm:w-auto"
                            icon={CalendarOff}
                            loading={pending || previewPending}
                        >
                            Dodaj urlop
                        </Button>
                    </form>
                </CardContent>
            </Card>

            <PlannedDateExceptionsList
                title="Zaplanowane urlopy"
                description="Kolejne całodniowe urlopy z tym samym opisem są pokazane jako jeden zakres."
                emptyMessage="Brak zaplanowanych urlopów instruktora."
                exceptions={plannedVacations}
                badgeLabel="Urlop"
                schoolSlug={schoolSlug}
                canManageLessons={canManageLessons}
                deleteAction={deleteAction}
                previewAction={previewAction}
                allDateExceptions={normalizedExceptions}
                summaryLabel={getVacationSummaryLabel}
                singleDeleteLabel="Usuń dzień"
                rangeDeleteLabel={(daysCount) =>
                    `Usuń cały zakres (${formatDaysPl(daysCount)})`
                }
            />

            <VacationLeaveConfirmationDialog
                schoolSlug={schoolSlug}
                confirmation={confirmation}
                schedulingOptions={schedulingOptions}
                pending={pending}
                onClose={closeConfirmation}
                onConfirm={handleConfirm}
            />
        </div>
    );
};
