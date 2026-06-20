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

import { AlertTriangle, CalendarOff, Save } from 'lucide-react';

import { DatePicker, type DateRangeValue } from '@/components/date-picker';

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
import type {
    AvailabilityChangePreview,
    AvailabilityDateException,
} from '@/lib/availability';
import { formatDate } from '@/lib/formatters/date';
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

type AvailabilityPreviewAction = (
    formData: FormData,
) => Promise<
    | { success: true; preview: AvailabilityChangePreview }
    | { success: false; message: string }
>;

interface VacationConfirmation {
    rangeLabel: string;
    calendarDaysCount: number;
    skippedWorkingDaysCount: number;
    skippedWorkingDates: string[];
    preview: AvailabilityChangePreview;
}

interface VacationLeaveEditorProps {
    schoolUuid: string;
    exceptions: AvailabilityDateException[];
    weeklyAvailability: WeeklyAvailability;
    createAction: (state: FormState, formData: FormData) => Promise<FormState>;
    deleteAction: (state: FormState, formData: FormData) => Promise<FormState>;
    previewAction: AvailabilityPreviewAction;
}

const initialState: FormState = {
    success: false,
};

const getVacationSummaryLabel = (itemsCount: number) => {
    if (itemsCount === 1) return '1 zakres';

    const lastDigit = itemsCount % 10;
    const lastTwoDigits = itemsCount % 100;
    const plural =
        lastDigit >= 2 &&
        lastDigit <= 4 &&
        (lastTwoDigits < 12 || lastTwoDigits > 14)
            ? 'zakresy'
            : 'zakresów';

    return `${itemsCount} ${plural}`;
};

export const VacationLeaveEditor = ({
    schoolUuid,
    exceptions,
    weeklyAvailability,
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
            buildDateExceptionsFormData(schoolUuid, nextExceptions),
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
                            name="schoolUuid"
                            value={schoolUuid}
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
                schoolUuid={schoolUuid}
                deleteAction={deleteAction}
                summaryLabel={getVacationSummaryLabel}
                singleDeleteLabel="Usuń dzień"
                rangeDeleteLabel={(daysCount) =>
                    `Usuń cały zakres (${daysCount} dni)`
                }
            />

            <AlertDialog
                open={confirmation !== null}
                onOpenChange={(open) => {
                    if (open) return;
                    setConfirmation(null);
                    setPendingCreateExceptions(null);
                }}
            >
                <AlertDialogContent className="max-h-[calc(100vh-2rem)] overflow-hidden sm:max-w-2xl">
                    <AlertDialogHeader className="min-h-0 justify-items-stretch text-left">
                        <AlertDialogTitle>Potwierdzić urlop?</AlertDialogTitle>
                        <AlertDialogDescription asChild>
                            <div className="max-h-[calc(100vh-12rem)] w-full space-y-4 overflow-y-auto pr-1 text-left text-sm">
                                {confirmation && (
                                    <>
                                        <div className="w-full rounded-xl border p-4">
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

                                        {confirmation.skippedWorkingDates
                                            .length > 0 && (
                                            <div className="w-full rounded-xl border p-4">
                                                <p className="mb-2 font-bold">
                                                    Dni robocze w wybranym
                                                    zakresie
                                                </p>
                                                <div className="flex flex-wrap gap-2">
                                                    {confirmation.skippedWorkingDates.map(
                                                        (date) => (
                                                            <span
                                                                key={date}
                                                                className="bg-muted rounded-md px-2 py-1 text-xs"
                                                            >
                                                                {formatDate(
                                                                    date,
                                                                )}
                                                            </span>
                                                        ),
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {confirmation.preview
                                            .hasLessonConflicts ? (
                                            <div className="bg-destructive/10 text-destructive w-full space-y-3 rounded-xl p-4">
                                                <div className="flex gap-3">
                                                    <AlertTriangle
                                                        className="mt-0.5 size-4 shrink-0"
                                                        aria-hidden="true"
                                                    />
                                                    <div className="space-y-1">
                                                        <p className="font-bold">
                                                            W wybranym urlopie
                                                            są zaplanowane
                                                            lekcje:{' '}
                                                            {
                                                                confirmation
                                                                    .preview
                                                                    .conflictingLessonsCount
                                                            }.
                                                        </p>
                                                        <p>
                                                            Najpierw przełóż albo
                                                            odwołaj te lekcje.
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="space-y-2">
                                                    {confirmation.preview.conflictingLessons.map(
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
                                            <div className="text-muted-foreground w-full rounded-xl border p-4">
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
                            onClick={handleConfirm}
                            disabled={pending}
                        >
                            {pending ? (
                                <Spinner />
                            ) : (
                                <Save className="size-4" />
                            )}
                            Potwierdź urlop
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
};
