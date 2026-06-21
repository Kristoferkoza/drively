'use client';

import {
    startTransition,
    useActionState,
    useMemo,
    useRef,
    useState,
} from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { AlertTriangle, CalendarPlus, Save } from 'lucide-react';

import { DatePicker } from '@/components/date-picker';
import { TimeInput } from '@/components/inputs/TimeInput';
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
import { schoolRoutes } from '@/lib/routes';
import type { TimeRange } from '@/lib/time';
import { isTimeHHmm, timeToMinutes } from '@/lib/time/utils';
import type { FormState } from '@/types/formState';

import { DateExceptionsHiddenFields } from '../../moj-grafik/components/date-exceptions/DateExceptionsHiddenFields';
import { PlannedDateExceptionsList } from '../../moj-grafik/components/date-exceptions/PlannedDateExceptionsList';
import type { EditableAvailabilityDateException } from '../../moj-grafik/components/date-exceptions/dateExceptionHelpers';
import {
    buildDateExceptionsFormData,
    buildExtraAvailabilityDateException,
    buildExtraAvailabilityDateExceptions,
    getHoursBetween,
    getOverlappingDateExceptions,
    mergeDateExceptions,
    normalizeEditableDateExceptions,
    toPlannedDateExceptionSummary,
} from '../../moj-grafik/components/date-exceptions/dateExceptionPlanning';

type AvailabilityPreviewAction = (
    formData: FormData,
) => Promise<
    | { success: true; preview: AvailabilityChangePreview }
    | { success: false; message: string }
>;

type ExtraAvailabilityOverlapPreview =
    AvailabilityChangePreview['extraAvailabilityOverlaps'][number];

interface ExtraAvailabilityVacationConflict {
    date: string;
    from: string;
    to: string;
    vacations: EditableAvailabilityDateException[];
}

interface ExtraAvailabilityExistingTermConflict {
    date: string;
    from: string;
    to: string;
    existingTerms: EditableAvailabilityDateException[];
}

interface ExtraAvailabilityConfirmation {
    date: string;
    requestedFrom: string;
    requestedTo: string;
    requestedHours: number;
    savedRanges: TimeRange[];
    savedHours: number;
    preview: AvailabilityChangePreview;
    overlapPreview?: ExtraAvailabilityOverlapPreview;
}

interface ExtraAvailabilityEditorProps {
    schoolUuid: string;
    exceptions: AvailabilityDateException[];
    createAction: (state: FormState, formData: FormData) => Promise<FormState>;
    deleteAction: (state: FormState, formData: FormData) => Promise<FormState>;
    previewAction: AvailabilityPreviewAction;
}

const initialState: FormState = {
    success: false,
};

const getExtraAvailabilitySummaryLabel = (itemsCount: number) => {
    if (itemsCount === 1) return '1 termin';

    const lastDigit = itemsCount % 10;
    const lastTwoDigits = itemsCount % 100;
    const plural =
        lastDigit >= 2 &&
        lastDigit <= 4 &&
        (lastTwoDigits < 12 || lastTwoDigits > 14)
            ? 'terminy'
            : 'terminów';

    return `${itemsCount} ${plural}`;
};

const formatHours = (hours: number) =>
    new Intl.NumberFormat('pl-PL', {
        maximumFractionDigits: 2,
        minimumFractionDigits: Number.isInteger(hours) ? 0 : 1,
    }).format(hours);

const getExtraAvailabilityErrorMessage = (message: string) => {
    const normalizedMessage = message.toLowerCase();

    if (
        normalizedMessage.includes('nachodzi') ||
        normalizedMessage.includes('nakłada') ||
        normalizedMessage.includes('pokrywa')
    ) {
        return 'Wybrany termin pokrywa się z istniejącym wpisem. Zmień godziny albo usuń wcześniejszy wpis z listy.';
    }

    return message;
};

export const ExtraAvailabilityEditor = ({
    schoolUuid,
    exceptions,
    createAction,
    deleteAction,
    previewAction,
}: ExtraAvailabilityEditorProps) => {
    const router = useRouter();
    const formRef = useRef<HTMLFormElement>(null);
    const [state, formAction, pending] = useActionState(
        createAction,
        initialState,
    );
    const [date, setDate] = useState('');
    const [from, setFrom] = useState('08:00');
    const [to, setTo] = useState('16:00');
    const [note, setNote] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [confirmation, setConfirmation] =
        useState<ExtraAvailabilityConfirmation | null>(null);
    const [previewPending, setPreviewPending] = useState(false);
    const [pendingCreateExceptions, setPendingCreateExceptions] = useState<
        EditableAvailabilityDateException[] | null
    >(null);
    const [vacationConflict, setVacationConflict] =
        useState<ExtraAvailabilityVacationConflict | null>(null);
    const [existingTermConflict, setExistingTermConflict] =
        useState<ExtraAvailabilityExistingTermConflict | null>(null);

    const normalizedExceptions = useMemo(
        () => normalizeEditableDateExceptions(exceptions),
        [exceptions],
    );
    const plannedExtraAvailability = useMemo(
        () =>
            toPlannedDateExceptionSummary(
                normalizedExceptions.filter(
                    (exception) => exception.isAvailable,
                ),
            ),
        [normalizedExceptions],
    );
    const hiddenExceptions = pendingCreateExceptions ?? [];

    useFormStateToast(state, {
        onSuccess: () => {
            setDate('');
            setFrom('08:00');
            setTo('16:00');
            setNote('');
            setError(null);
            setConfirmation(null);
            setPendingCreateExceptions(null);
            setVacationConflict(null);
            setExistingTermConflict(null);
            router.refresh();
        },
    });

    const prepareSubmission = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError(null);

        if (!date) {
            setError('Wybierz dzień dodatkowego terminu.');
            return;
        }

        if (!isTimeHHmm(from) || !isTimeHHmm(to)) {
            setError('Podaj godziny w formacie HH:mm.');
            return;
        }

        if (timeToMinutes(from) >= timeToMinutes(to)) {
            setError('Godzina końca musi być późniejsza niż godzina początku.');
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
        const nextExceptions = mergeDateExceptions(normalizedExceptions, [
            extraAvailabilityException,
        ]);

        setPreviewPending(true);
        const previewResult = await previewAction(
            buildDateExceptionsFormData(schoolUuid, nextExceptions),
        );
        setPreviewPending(false);

        if (previewResult.success === false) {
            setError(getExtraAvailabilityErrorMessage(previewResult.message));
            return;
        }

        const overlapPreview =
            previewResult.preview.extraAvailabilityOverlaps.find(
                (overlap) =>
                    overlap.date === date &&
                    overlap.requestedRange.from === from &&
                    overlap.requestedRange.to === to,
            );
        const suggestedRanges = overlapPreview?.suggestedRanges ?? [];
        let exceptionsToCreate: EditableAvailabilityDateException[] = [
            extraAvailabilityException,
        ];

        if (suggestedRanges.length > 0) {
            exceptionsToCreate = buildExtraAvailabilityDateExceptions({
                date,
                ranges: suggestedRanges,
                note,
            });
        }

        if (overlapPreview?.isFullyCovered) {
            exceptionsToCreate = [];
        }

        const savedRanges = exceptionsToCreate.map(({ from, to }) => ({
            from,
            to,
        }));

        setPendingCreateExceptions(exceptionsToCreate);
        setConfirmation({
            date,
            requestedFrom: from,
            requestedTo: to,
            requestedHours: getHoursBetween(from, to),
            savedRanges,
            savedHours: getSuggestedHours(savedRanges),
            preview: previewResult.preview,
            overlapPreview,
        });
    };

    const handleConfirm = () => {
        if (!formRef.current || !pendingCreateExceptions?.length) return;

        startTransition(() => {
            formAction(new FormData(formRef.current!));
        });
    };

    const getSuggestedHours = (ranges: TimeRange[]) =>
        ranges.reduce(
            (total, range) => total + getHoursBetween(range.from, range.to),
            0,
        );

    const applySuggestedRange = (range: TimeRange) => {
        setFrom(range.from);
        setTo(range.to);
        setConfirmation(null);
        setPendingCreateExceptions(null);
    };

    return (
        <div className="space-y-4">
            <Card>
                <CardHeader>
                    <CardTitle>Dodaj dodatkowy termin</CardTitle>
                    <CardDescription>
                        Wybierz dzień i godziny pracy poza standardowym
                        grafikiem instruktora. Jeśli część zakresu jest już w
                        grafiku, zapiszemy tylko realnie dodatkowy fragment.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form
                        ref={formRef}
                        className="space-y-4"
                        onSubmit={prepareSubmission}
                    >
                        <input
                            type="hidden"
                            name="schoolUuid"
                            value={schoolUuid}
                        />
                        <DateExceptionsHiddenFields
                            exceptions={hiddenExceptions}
                        />

                        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_10rem_10rem]">
                            <div className="space-y-2">
                                <Label htmlFor="extra-availability-date">
                                    Dzień
                                </Label>
                                <DatePicker
                                    id="extra-availability-date"
                                    mode="single"
                                    value={date}
                                    onValueChange={(nextDate) => {
                                        setDate(nextDate);
                                        setVacationConflict(null);
                                        setExistingTermConflict(null);
                                    }}
                                    placeholder="Wybierz dzień"
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="extra-availability-from">
                                    Od
                                </Label>
                                <TimeInput
                                    id="extra-availability-from"
                                    value={from}
                                    onChange={(event) => {
                                        setFrom(event.target.value);
                                        setVacationConflict(null);
                                        setExistingTermConflict(null);
                                    }}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="extra-availability-to">
                                    Do
                                </Label>
                                <TimeInput
                                    id="extra-availability-to"
                                    value={to}
                                    onChange={(event) => {
                                        setTo(event.target.value);
                                        setVacationConflict(null);
                                        setExistingTermConflict(null);
                                    }}
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="extra-availability-note">
                                Opis
                            </Label>
                            <Textarea
                                id="extra-availability-note"
                                value={note}
                                onChange={(event) =>
                                    setNote(event.target.value)
                                }
                                placeholder="Np. sobotni dyżur, dodatkowy termin po południu"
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
                                <CalendarPlus
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                            )}
                            Dodaj dodatkowy termin
                        </Button>
                    </form>
                </CardContent>
            </Card>

            <PlannedDateExceptionsList
                title="Dodatkowe terminy"
                description="Jednorazowe godziny pracy poza standardowym grafikiem instruktora."
                emptyMessage="Brak zaplanowanych dodatkowych terminów pracy."
                exceptions={plannedExtraAvailability}
                badgeLabel="Dodatkowy termin"
                schoolUuid={schoolUuid}
                deleteAction={deleteAction}
                previewAction={previewAction}
                allDateExceptions={normalizedExceptions}
                summaryLabel={getExtraAvailabilitySummaryLabel}
                singleDeleteLabel="Usuń termin"
            />

            <AlertDialog
                open={vacationConflict !== null}
                onOpenChange={(open) => {
                    if (open) return;
                    setVacationConflict(null);
                }}
            >
                <AlertDialogContent className="sm:max-w-2xl">
                    <AlertDialogHeader className="justify-items-stretch text-left">
                        <AlertDialogTitle>Najpierw usuń urlop</AlertDialogTitle>
                        <AlertDialogDescription asChild>
                            <div className="w-full space-y-4 text-left text-sm">
                                {vacationConflict && (
                                    <>
                                        <div className="w-full rounded-xl border p-4">
                                            <p className="font-bold">
                                                {formatDate(
                                                    vacationConflict.date,
                                                    { long: true },
                                                )}
                                            </p>
                                            <p className="text-muted-foreground mt-1">
                                                Wybrany zakres:{' '}
                                                {vacationConflict.from} -{' '}
                                                {vacationConflict.to}
                                            </p>
                                        </div>

                                        <div className="bg-destructive/10 text-destructive w-full space-y-3 rounded-xl p-4">
                                            <div className="flex gap-3">
                                                <AlertTriangle
                                                    className="mt-0.5 size-4 shrink-0"
                                                    aria-hidden="true"
                                                />
                                                <div className="space-y-1">
                                                    <p className="font-bold">
                                                        Ten termin wypada w
                                                        czasie zaplanowanego
                                                        urlopu.
                                                    </p>
                                                    <p>
                                                        Usuń najpierw urlop albo
                                                        niedostępność z tego
                                                        dnia, a potem dodaj
                                                        dodatkowy termin pracy.
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                {vacationConflict.vacations.map(
                                                    (vacation) => (
                                                        <div
                                                            key={`${vacation.date}-${vacation.from}-${vacation.to}-${vacation.note}`}
                                                            className="bg-background/80 w-full rounded-lg p-3"
                                                        >
                                                            <p className="font-bold">
                                                                {formatDate(
                                                                    vacation.date,
                                                                    {
                                                                        long: true,
                                                                    },
                                                                )}
                                                            </p>
                                                            <p className="text-xs">
                                                                {vacation.from}{' '}
                                                                - {vacation.to}
                                                                {vacation.note
                                                                    ? ` · ${vacation.note}`
                                                                    : ''}
                                                            </p>
                                                        </div>
                                                    ),
                                                )}
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Wróć</AlertDialogCancel>
                        <Button asChild size="sm">
                            <Link
                                href={schoolRoutes.vacations.format({
                                    schoolUuid,
                                })}
                            >
                                Przejdź do urlopów
                            </Link>
                        </Button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <AlertDialog
                open={existingTermConflict !== null}
                onOpenChange={(open) => {
                    if (open) return;
                    setExistingTermConflict(null);
                }}
            >
                <AlertDialogContent className="sm:max-w-2xl">
                    <AlertDialogHeader className="justify-items-stretch text-left">
                        <AlertDialogTitle>
                            Ten termin już częściowo istnieje
                        </AlertDialogTitle>
                        <AlertDialogDescription asChild>
                            <div className="w-full space-y-4 text-left text-sm">
                                {existingTermConflict && (
                                    <>
                                        <div className="w-full rounded-xl border p-4">
                                            <p className="font-bold">
                                                {formatDate(
                                                    existingTermConflict.date,
                                                    { long: true },
                                                )}
                                            </p>
                                            <p className="text-muted-foreground mt-1">
                                                Wybrany zakres:{' '}
                                                {existingTermConflict.from} -{' '}
                                                {existingTermConflict.to}
                                            </p>
                                        </div>

                                        <div className="bg-destructive/10 text-destructive w-full space-y-3 rounded-xl p-4">
                                            <div className="flex gap-3">
                                                <AlertTriangle
                                                    className="mt-0.5 size-4 shrink-0"
                                                    aria-hidden="true"
                                                />
                                                <div className="space-y-1">
                                                    <p className="font-bold">
                                                        Wybrany zakres pokrywa
                                                        się z innym dodatkowym
                                                        terminem.
                                                    </p>
                                                    <p>
                                                        Zmień godziny albo usuń
                                                        wcześniejszy wpis z
                                                        listy dodatkowych
                                                        terminów. Dzięki temu w
                                                        grafiku nie pojawią się
                                                        zdublowane zakresy.
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                {existingTermConflict.existingTerms.map(
                                                    (term) => (
                                                        <div
                                                            key={`${term.date}-${term.from}-${term.to}-${term.note}`}
                                                            className="bg-background/80 w-full rounded-lg p-3"
                                                        >
                                                            <p className="font-bold">
                                                                {formatDate(
                                                                    term.date,
                                                                    {
                                                                        long: true,
                                                                    },
                                                                )}
                                                            </p>
                                                            <p className="text-xs">
                                                                {term.from} -{' '}
                                                                {term.to}
                                                                {term.note
                                                                    ? ` · ${term.note}`
                                                                    : ''}
                                                            </p>
                                                        </div>
                                                    ),
                                                )}
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Wróć</AlertDialogCancel>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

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
                        <AlertDialogTitle>
                            Potwierdzić dodatkowy termin?
                        </AlertDialogTitle>
                        <AlertDialogDescription asChild>
                            <div className="max-h-[calc(100vh-12rem)] w-full space-y-4 overflow-y-auto pr-1 text-left text-sm">
                                {confirmation && (
                                    <>
                                        <div className="w-full rounded-xl border p-4">
                                            <p className="font-bold">
                                                {formatDate(confirmation.date, {
                                                    long: true,
                                                })}
                                            </p>
                                            <p className="text-muted-foreground mt-1">
                                                Wybrany zakres:{' '}
                                                {confirmation.requestedFrom} -{' '}
                                                {confirmation.requestedTo}
                                                {' · '}
                                                {formatHours(
                                                    confirmation.requestedHours,
                                                )}{' '}
                                                h
                                            </p>

                                            {confirmation.savedRanges.length >
                                            0 ? (
                                                <div className="mt-3 space-y-2">
                                                    <p className="font-bold">
                                                        Do zapisu:{' '}
                                                        {confirmation
                                                            .savedRanges
                                                            .length > 1
                                                            ? `${confirmation.savedRanges.length} osobne zakresy`
                                                            : '1 zakres'}
                                                    </p>
                                                    <div className="flex flex-wrap gap-2">
                                                        {confirmation.savedRanges.map(
                                                            (range) => (
                                                                <span
                                                                    key={`${range.from}-${range.to}`}
                                                                    className="bg-muted rounded-md px-2 py-1 text-xs"
                                                                >
                                                                    {range.from}{' '}
                                                                    - {range.to}
                                                                </span>
                                                            ),
                                                        )}
                                                    </div>
                                                    <p className="text-muted-foreground">
                                                        Realny dodatkowy czas:{' '}
                                                        {formatHours(
                                                            confirmation.savedHours,
                                                        )}{' '}
                                                        h
                                                    </p>
                                                </div>
                                            ) : (
                                                <p className="text-destructive mt-3 font-bold">
                                                    Brak dodatkowych godzin do
                                                    zapisania poza standardowym
                                                    grafikiem.
                                                </p>
                                            )}
                                        </div>

                                        {confirmation.overlapPreview && (
                                            <div className="bg-destructive/10 text-destructive w-full space-y-3 rounded-xl p-4">
                                                <div className="flex gap-3">
                                                    <AlertTriangle
                                                        className="mt-0.5 size-4 shrink-0"
                                                        aria-hidden="true"
                                                    />
                                                    <div className="space-y-1">
                                                        <p className="font-bold">
                                                            Wybrany zakres
                                                            nachodzi na
                                                            standardowy grafik.
                                                        </p>
                                                        <p>
                                                            Po pominięciu
                                                            zwykłej dostępności
                                                            realnie zostaje{' '}
                                                            {formatHours(
                                                                getSuggestedHours(
                                                                    confirmation
                                                                        .overlapPreview
                                                                        .suggestedRanges,
                                                                ),
                                                            )}{' '}
                                                            h dodatkowego czasu.
                                                            Formularz zapisze
                                                            tylko skorygowane
                                                            fragmenty.
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="space-y-2">
                                                    <p className="font-bold">
                                                        Standardowe zakresy
                                                        pokrycia
                                                    </p>
                                                    <div className="flex flex-wrap gap-2">
                                                        {confirmation.overlapPreview.overlappingWeeklyRanges.map(
                                                            (range) => (
                                                                <span
                                                                    key={`${range.from}-${range.to}`}
                                                                    className="bg-background/80 rounded-md px-2 py-1 text-xs"
                                                                >
                                                                    {range.from}{' '}
                                                                    - {range.to}
                                                                </span>
                                                            ),
                                                        )}
                                                    </div>
                                                </div>

                                                {confirmation.overlapPreview
                                                    .isFullyCovered ? (
                                                    <p className="font-bold">
                                                        Cały wybrany zakres
                                                        mieści się już w
                                                        standardowym grafiku,
                                                        więc nie zostanie
                                                        utworzony duplikat.
                                                    </p>
                                                ) : (
                                                    confirmation.overlapPreview
                                                        .suggestedRanges
                                                        .length > 0 && (
                                                        <div className="space-y-2">
                                                            <p className="font-bold">
                                                                Możesz zawęzić
                                                                formularz do
                                                                jednego zakresu
                                                            </p>
                                                            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                                                                {confirmation.overlapPreview.suggestedRanges.map(
                                                                    (range) => (
                                                                        <Button
                                                                            key={`${range.from}-${range.to}`}
                                                                            type="button"
                                                                            variant="outline"
                                                                            className="w-full sm:w-auto"
                                                                            onClick={() =>
                                                                                applySuggestedRange(
                                                                                    range,
                                                                                )
                                                                            }
                                                                        >
                                                                            {
                                                                                range.from
                                                                            }{' '}
                                                                            -{' '}
                                                                            {
                                                                                range.to
                                                                            }
                                                                        </Button>
                                                                    ),
                                                                )}
                                                            </div>
                                                        </div>
                                                    )
                                                )}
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
                            disabled={
                                pending || !confirmation?.savedRanges.length
                            }
                        >
                            {pending ? (
                                <Spinner />
                            ) : (
                                <Save className="size-4" />
                            )}
                            Zapisz termin
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
};
