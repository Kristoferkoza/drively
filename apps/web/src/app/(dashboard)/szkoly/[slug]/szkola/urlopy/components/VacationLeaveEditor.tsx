'use client';

import {
    startTransition,
    useActionState,
    useMemo,
    useRef,
    useState,
} from 'react';
import type { FormEvent } from 'react';
import { useRouter } from 'next/navigation';

import { CalendarOff } from 'lucide-react';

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
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import type { AvailabilityDateException } from '@/lib/availability';
import type {
    DrivingLesson,
    LessonSchedulingOptions,
} from '@/lib/lesson/schemas';
import type { WeeklyAvailability } from '@/lib/time';
import type { FormState } from '@/types/formState';

import { DateExceptionsHiddenFields } from '../../moj-grafik/components/date-exceptions/DateExceptionsHiddenFields';
import { PlannedDateExceptionsList } from '../../moj-grafik/components/date-exceptions/PlannedDateExceptionsList';
import type { EditableAvailabilityDateException } from '../../moj-grafik/components/date-exceptions/dateExceptionHelpers';
import {
    buildDateExceptionsFormData,
    buildVacationDateExceptions,
    getDateRange,
    getDateRangeLabel,
    getWorkingDatesInRange,
    mergeDateExceptions,
    normalizeEditableDateExceptions,
    toGroupedVacationDateExceptionSummary,
} from '../../moj-grafik/components/date-exceptions/dateExceptionPlanning';
import { VacationLeaveConfirmationDialog } from './VacationLeaveConfirmationDialog';
import type {
    AvailabilityPreviewAction,
    VacationConfirmation,
} from './vacationLeaveEditorHelpers';
import { getVacationSummaryLabel } from './vacationLeaveEditorHelpers';

interface VacationLeaveEditorProps {
    schoolSlug: string;
    exceptions: AvailabilityDateException[];
    weeklyAvailability: WeeklyAvailability;
    upcomingLessons: DrivingLesson[];
    schedulingOptions: LessonSchedulingOptions | null;
    createAction: (state: FormState, formData: FormData) => Promise<FormState>;
    deleteAction: (state: FormState, formData: FormData) => Promise<FormState>;
    previewAction: AvailabilityPreviewAction;
}

const initialState: FormState = {
    success: false,
};

export const VacationLeaveEditor = ({
    schoolSlug,
    exceptions,
    weeklyAvailability,
    upcomingLessons,
    schedulingOptions,
    createAction,
    deleteAction,
    previewAction,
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
    const lessonByUuid = useMemo(
        () => new Map(upcomingLessons.map((lesson) => [lesson.uuid, lesson])),
        [upcomingLessons],
    );

    const handleVacationRangeChange = (range: DateRangeValue) => {
        setStartDate(range.from ?? '');
        setEndDate(range.to ?? '');
    };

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

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError(null);

        if (!startDate || !endDate) {
            setError('Wybierz datę rozpoczęcia i zakończenia urlopu.');
            return;
        }

        const vacationDates = getDateRange(startDate, endDate);
        if (vacationDates.length === 0) {
            setError(
                'Zakres urlopu jest nieprawidłowy albo dłuższy niż 366 dni.',
            );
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
                    <CardTitle>Zaplanuj urlop</CardTitle>
                    <CardDescription>
                        Wybierz dni, w których instruktor nie prowadzi zajęć.
                        Kolejne całodniowe wpisy z tym samym opisem pokażemy
                        jako jeden zakres.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form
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
                            <Label htmlFor="vacation-date-range">
                                Zakres urlopu
                            </Label>
                            <DatePicker
                                id="vacation-date-range"
                                mode="range"
                                value={{ from: startDate, to: endDate }}
                                onValueChange={handleVacationRangeChange}
                                placeholder="Wybierz zakres dat"
                                required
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
                            <p className="text-destructive text-sm font-bold">
                                {error}
                            </p>
                        )}

                        <Button
                            type="submit"
                            className="w-full sm:w-auto"
                            disabled={pending || previewPending}
                        >
                            {pending || previewPending ? (
                                <Spinner />
                            ) : (
                                <CalendarOff
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                            )}
                            Dodaj urlop
                        </Button>
                    </form>
                </CardContent>
            </Card>

            <PlannedDateExceptionsList
                title="Urlopy"
                description="Kolejne całodniowe urlopy z tym samym opisem są pokazane jako jeden zakres."
                emptyMessage="Brak zaplanowanych urlopów instruktora."
                exceptions={plannedVacations}
                badgeLabel="Urlop"
                schoolSlug={schoolSlug}
                deleteAction={deleteAction}
                previewAction={previewAction}
                allDateExceptions={normalizedExceptions}
                summaryLabel={getVacationSummaryLabel}
                singleDeleteLabel="Usuń dzień"
                rangeDeleteLabel={(daysCount) =>
                    `Usuń cały zakres (${daysCount} dni)`
                }
            />

            <VacationLeaveConfirmationDialog
                schoolSlug={schoolSlug}
                confirmation={confirmation}
                lessonByUuid={lessonByUuid}
                schedulingOptions={schedulingOptions}
                pending={pending}
                onClose={closeConfirmation}
                onConfirm={handleConfirm}
            />
        </div>
    );
};
