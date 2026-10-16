'use client';

import {
    startTransition,
    useActionState,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import type { SubmitEvent } from 'react';
import { useRouter } from 'next/navigation';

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

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import type { AvailabilityDateException } from '@/lib/availability';
import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';
import type { WeeklyAvailability } from '@/lib/time';
import type { FormState } from '@/types/form-state';
import { formatDaysPl } from '@/utils/pluralize-pl';

import { DateExceptionsHiddenFields } from '../../moj-grafik/components/date-exceptions/DateExceptionsHiddenFields';
import { PlannedDateExceptionsList } from '../../moj-grafik/components/date-exceptions/PlannedDateExceptionsList';
import type { EditableAvailabilityDateException } from '../../moj-grafik/components/date-exceptions/date-exception-helpers';
import {
    buildDateExceptionsFormData,
    buildVacationDateExceptions,
    getDateRange,
    getDateRangeLabel,
    getWorkingDatesInRange,
    mergeDateExceptions,
    normalizeEditableDateExceptions,
    toGroupedVacationDateExceptionSummary,
} from '../../moj-grafik/components/date-exceptions/date-exception-planning';
import { VacationLeaveConfirmationDialog } from './VacationLeaveConfirmationDialog';
import type {
    AvailabilityPreviewAction,
    VacationConfirmation,
} from './vacation-leave-editor-helpers';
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

const initialState: FormState = {
    success: false,
};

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
    const router = useRouter();
    const formRef = useRef<HTMLFormElement>(null);
    const [state, formAction, pending] = useActionState(
        createAction,
        initialState,
    );
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [note, setNote] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [rangeError, setRangeError] = useState<{ message: string } | null>(
        null,
    );
    const [confirmation, setConfirmation] =
        useState<VacationConfirmation | null>(null);
    const [previewPending, setPreviewPending] = useState(false);
    const [pendingCreateExceptions, setPendingCreateExceptions] = useState<
        EditableAvailabilityDateException[] | null
    >(null);

    const normalizedExceptions = useMemo(
        () => normalizeEditableDateExceptions(exceptions),
        [exceptions],
    );
    const plannedVacations = useMemo(
        () =>
            toGroupedVacationDateExceptionSummary(
                normalizedExceptions.filter(
                    (exception) => !exception.isAvailable,
                ),
            ),
        [normalizedExceptions],
    );
    const hiddenExceptions = pendingCreateExceptions ?? [];

    const handleVacationRangeChange = (range: DateRangeValue) => {
        setStartDate(range.from ?? '');
        setEndDate(range.to ?? '');
        setRangeError(null);
    };

    // A new object per refusal, so submitting the same mistake twice still moves focus to the field.
    useEffect(() => {
        if (rangeError) document.getElementById(RANGE_ID)?.focus();
    }, [rangeError]);

    useFormStateToast(state, {
        onSuccess: () => {
            setStartDate('');
            setEndDate('');
            setNote('');
            setError(null);
            setConfirmation(null);
            setPendingCreateExceptions(null);
            router.refresh();
        },
    });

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
        const nextExceptions = mergeDateExceptions(
            normalizedExceptions,
            vacationExceptions,
        );
        const skippedWorkingDates = getWorkingDatesInRange(
            weeklyAvailability,
            vacationDates,
        );

        setPreviewPending(true);
        const previewResult = await previewAction(
            buildDateExceptionsFormData(schoolSlug, nextExceptions),
        );
        setPreviewPending(false);

        if (previewResult.success === false) {
            setError(previewResult.message);
            return;
        }

        setPendingCreateExceptions(vacationExceptions);
        setConfirmation({
            rangeLabel: getDateRangeLabel(startDate, endDate),
            calendarDaysCount: vacationDates.length,
            skippedWorkingDaysCount: skippedWorkingDates.length,
            skippedWorkingDates,
            preview: previewResult.preview,
        });
    };

    const handleConfirm = () => {
        if (!formRef.current) return;

        startTransition(() => {
            formAction(new FormData(formRef.current!));
        });
    };

    const closeConfirmation = () => {
        setConfirmation(null);
        setPendingCreateExceptions(null);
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
