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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import type { AvailabilityDateException } from '@/lib/availability';
import { formatDate } from '@/lib/formatters/date';
import type { WeeklyAvailability } from '@/lib/time';
import type { FormState } from '@/types/formState';

import { DateExceptionsHiddenFields } from '../../moj-grafik/components/date-exceptions/DateExceptionsHiddenFields';
import { PlannedDateExceptionsList } from '../../moj-grafik/components/date-exceptions/PlannedDateExceptionsList';
import type { EditableAvailabilityDateException } from '../../moj-grafik/components/date-exceptions/dateExceptionHelpers';
import {
    buildVacationDateExceptions,
    getDateRange,
    getDateRangeLabel,
    getWorkingDatesInRange,
    mergeDateExceptions,
    normalizeEditableDateExceptions,
    toPlannedDateExceptionSummary,
} from '../../moj-grafik/components/date-exceptions/dateExceptionPlanning';

interface VacationConfirmation {
    rangeLabel: string;
    calendarDaysCount: number;
    skippedWorkingDaysCount: number;
    skippedWorkingDates: string[];
}

interface VacationLeaveEditorProps {
    schoolUuid: string;
    exceptions: AvailabilityDateException[];
    weeklyAvailability: WeeklyAvailability;
    action: (state: FormState, formData: FormData) => Promise<FormState>;
}

const initialState: FormState = {
    success: false,
};

export const VacationLeaveEditor = ({
    schoolUuid,
    exceptions,
    weeklyAvailability,
    action,
}: VacationLeaveEditorProps) => {
    const router = useRouter();
    const formRef = useRef<HTMLFormElement>(null);
    const [state, formAction, pending] = useActionState(action, initialState);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [note, setNote] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [confirmation, setConfirmation] =
        useState<VacationConfirmation | null>(null);
    const [pendingExceptions, setPendingExceptions] =
        useState<EditableAvailabilityDateException[] | null>(null);

    const normalizedExceptions = useMemo(
        () => normalizeEditableDateExceptions(exceptions),
        [exceptions],
    );
    const plannedVacations = useMemo(
        () =>
            toPlannedDateExceptionSummary(
                normalizedExceptions.filter((exception) => !exception.isAvailable),
            ),
        [normalizedExceptions],
    );
    const hiddenExceptions = pendingExceptions ?? normalizedExceptions;

    useFormStateToast(state, {
        onSuccess: () => {
            setStartDate('');
            setEndDate('');
            setNote('');
            setError(null);
            setConfirmation(null);
            setPendingExceptions(null);
            router.refresh();
        },
    });

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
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

        setPendingExceptions(nextExceptions);
        setConfirmation({
            rangeLabel: getDateRangeLabel(startDate, endDate),
            calendarDaysCount: vacationDates.length,
            skippedWorkingDaysCount: skippedWorkingDates.length,
            skippedWorkingDates,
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
                    <CardTitle>Dodaj urlop</CardTitle>
                    <p className="text-muted-foreground text-sm">
                        Wybierz zakres dni. Każdy dzień w zakresie zostanie
                        zapisany jako całodniowa niedostępność instruktora.
                    </p>
                </CardHeader>
                <CardContent>
                    <form
                        ref={formRef}
                        className="space-y-4"
                        onSubmit={handleSubmit}
                    >
                        <input type="hidden" name="schoolUuid" value={schoolUuid} />
                        <DateExceptionsHiddenFields exceptions={hiddenExceptions} />

                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="vacation-start-date">Od</Label>
                                <Input
                                    id="vacation-start-date"
                                    type="date"
                                    value={startDate}
                                    onChange={(event) =>
                                        setStartDate(event.target.value)
                                    }
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="vacation-end-date">Do</Label>
                                <Input
                                    id="vacation-end-date"
                                    type="date"
                                    value={endDate}
                                    onChange={(event) => setEndDate(event.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="vacation-note">Opis</Label>
                            <Textarea
                                id="vacation-note"
                                value={note}
                                onChange={(event) => setNote(event.target.value)}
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
                            disabled={pending}
                        >
                            {pending ? (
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
                title="Zaplanowane urlopy i niedostępności"
                emptyMessage="Nie ma jeszcze zaplanowanych urlopów ani niedostępności instruktora."
                exceptions={plannedVacations}
                badgeLabel="Niedostępność"
            />

            <AlertDialog
                open={confirmation !== null}
                onOpenChange={(open) => {
                    if (open) return;
                    setConfirmation(null);
                    setPendingExceptions(null);
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Potwierdzić urlop?</AlertDialogTitle>
                        <AlertDialogDescription asChild>
                            <div className="space-y-4 text-left text-sm">
                                {confirmation && (
                                    <>
                                        <div className="rounded-xl border p-4">
                                            <p className="font-bold">
                                                {confirmation.rangeLabel}
                                            </p>
                                            <p className="text-muted-foreground mt-1">
                                                Liczba dni kalendarzowych:{' '}
                                                {confirmation.calendarDaysCount}
                                            </p>
                                            <p className="text-muted-foreground">
                                                Dni z grafiku instruktora do pominięcia:{' '}
                                                {
                                                    confirmation.skippedWorkingDaysCount
                                                }
                                            </p>
                                        </div>

                                        {confirmation.skippedWorkingDates.length > 0 && (
                                            <div className="rounded-xl border p-4">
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

                                        <div className="bg-destructive/10 text-destructive flex gap-3 rounded-xl p-4">
                                            <AlertTriangle
                                                className="mt-0.5 size-4 shrink-0"
                                                aria-hidden="true"
                                            />
                                            <p>
                                                Jeśli instruktor ma już zaplanowane
                                                lekcje w tych dniach, użytkownik musi
                                                zostać poinformowany, że zajęcia
                                                zostaną odwołane albo wymagają
                                                przeplanowania. Obecnie backend
                                                pozostaje źródłem prawdy dla blokady
                                                zapisu przy konflikcie.
                                            </p>
                                        </div>
                                    </>
                                )}
                            </div>
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={pending}>
                            Wróć
                        </AlertDialogCancel>
                        <AlertDialogAction onClick={handleConfirm} disabled={pending}>
                            {pending ? <Spinner /> : <Save className="size-4" />}
                            Potwierdź urlop
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
};
