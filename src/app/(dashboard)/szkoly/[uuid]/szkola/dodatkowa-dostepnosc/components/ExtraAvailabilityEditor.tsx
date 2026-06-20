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

import { AlertTriangle, CalendarPlus, Save } from 'lucide-react';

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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import type {
    AvailabilityChangePreview,
    AvailabilityDateException,
} from '@/lib/availability';
import { formatDate } from '@/lib/formatters/date';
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

const formatHours = (hours: number) =>
    new Intl.NumberFormat('pl-PL', {
        maximumFractionDigits: 2,
        minimumFractionDigits: Number.isInteger(hours) ? 0 : 1,
    }).format(hours);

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
            router.refresh();
        },
    });

    const prepareSubmission = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError(null);

        if (!date) {
            setError('Wybierz dzień dodatkowej dostępności.');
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
            setError(previewResult.message);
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
                    <CardTitle>Dodaj dodatkową dostępność</CardTitle>
                    <p className="text-muted-foreground text-sm">
                        Użyj tego formularza tylko dla jednorazowego terminu
                        poza standardowym grafikiem. Dla zwykłego tygodniowego
                        planu pracy użyj zakładki Mój grafik.
                    </p>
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
                                <Input
                                    id="extra-availability-date"
                                    type="date"
                                    value={date}
                                    onChange={(event) =>
                                        setDate(event.target.value)
                                    }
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
                                    onChange={(event) =>
                                        setFrom(event.target.value)
                                    }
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
                                    onChange={(event) =>
                                        setTo(event.target.value)
                                    }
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
                title="Zaplanowane dodatkowe dostępności"
                emptyMessage="Nie ma jeszcze zaplanowanych dodatkowych terminów pracy."
                exceptions={plannedExtraAvailability}
                badgeLabel="Dodatkowa dostępność"
                schoolUuid={schoolUuid}
                deleteAction={deleteAction}
            />

            <AlertDialog
                open={confirmation !== null}
                onOpenChange={(open) => {
                    if (open) return;
                    setConfirmation(null);
                    setPendingCreateExceptions(null);
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Potwierdzić dodatkową dostępność?
                        </AlertDialogTitle>
                        <AlertDialogDescription asChild>
                            <div className="space-y-4 text-left text-sm">
                                {confirmation && (
                                    <>
                                        <div className="rounded-xl border p-4">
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

                                            {confirmation.savedRanges.length > 0 ? (
                                                <div className="mt-3 space-y-2">
                                                    <p className="font-bold">
                                                        Do zapisu:{' '}
                                                        {confirmation.savedRanges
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
                                            <div className="bg-destructive/10 text-destructive space-y-3 rounded-xl p-4">
                                                <div className="flex gap-3">
                                                    <AlertTriangle
                                                        className="mt-0.5 size-4 shrink-0"
                                                        aria-hidden="true"
                                                    />
                                                    <div className="space-y-1">
                                                        <p className="font-bold">
                                                            Backend wykrył, że
                                                            ten zakres nachodzi
                                                            na standardowy
                                                            grafik.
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

                                        {confirmation.preview
                                            .hasLessonConflicts && (
                                            <div className="bg-destructive/10 text-destructive space-y-2 rounded-xl p-4">
                                                <p className="font-bold">
                                                    Backend znalazł kolidujące
                                                    lekcje.
                                                </p>
                                                {confirmation.preview.conflictingLessons.map(
                                                    (lesson) => (
                                                        <div
                                                            key={lesson.uuid}
                                                            className="bg-background/80 rounded-lg p-3"
                                                        >
                                                            <p className="font-bold">
                                                                {lesson.summary}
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
                            disabled={pending || !confirmation?.savedRanges.length}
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
