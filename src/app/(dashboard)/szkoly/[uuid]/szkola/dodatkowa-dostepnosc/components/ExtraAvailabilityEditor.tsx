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

import { CalendarPlus } from 'lucide-react';

import { DatePicker } from '@/components/date-picker';
import { TimeInput } from '@/components/inputs/TimeInput';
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
import {
    ExtraAvailabilityConfirmationDialog,
    ExtraAvailabilityExistingTermConflictDialog,
    ExtraAvailabilityVacationConflictDialog,
} from './ExtraAvailabilityDialogs';
import type {
    AvailabilityPreviewAction,
    ExtraAvailabilityConfirmation,
    ExtraAvailabilityExistingTermConflict,
    ExtraAvailabilityVacationConflict,
} from './extraAvailabilityEditorHelpers';
import {
    getExtraAvailabilityErrorMessage,
    getExtraAvailabilitySummaryLabel,
    getSuggestedHours,
} from './extraAvailabilityEditorHelpers';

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

    const closeConfirmation = () => {
        setConfirmation(null);
        setPendingCreateExceptions(null);
    };

    const applySuggestedRange = (range: TimeRange) => {
        setFrom(range.from);
        setTo(range.to);
        closeConfirmation();
    };

    const clearConflictDialogs = () => {
        setVacationConflict(null);
        setExistingTermConflict(null);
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
                                        clearConflictDialogs();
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
                                        clearConflictDialogs();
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
                                        clearConflictDialogs();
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

            <ExtraAvailabilityVacationConflictDialog
                schoolUuid={schoolUuid}
                conflict={vacationConflict}
                onClose={() => setVacationConflict(null)}
            />
            <ExtraAvailabilityExistingTermConflictDialog
                conflict={existingTermConflict}
                onClose={() => setExistingTermConflict(null)}
            />
            <ExtraAvailabilityConfirmationDialog
                confirmation={confirmation}
                pending={pending}
                onApplySuggestedRange={applySuggestedRange}
                onClose={closeConfirmation}
                onConfirm={handleConfirm}
            />
        </div>
    );
};
