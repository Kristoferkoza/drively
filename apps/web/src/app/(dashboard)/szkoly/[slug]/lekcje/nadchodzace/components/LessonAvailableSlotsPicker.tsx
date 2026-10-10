'use client';

import { useEffect, useMemo, useState } from 'react';

import { CalendarClock } from 'lucide-react';
import type { UseFormReturn } from 'react-hook-form';
import { useWatch } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { cn } from '@/lib/cn';
import {
    describeEmptySlotDay,
    formatLessonSlotDayLabel,
    formatLessonSlotsCount,
    getLessonAvailableSlotsMessage,
    getLessonSlotsDateTo,
    getVisibleLessonAvailableSlotDays,
    isIsoDateString,
} from '@/lib/lesson/available-slots';
import type {
    LessonAvailableSlot,
    LessonAvailableSlotDay,
} from '@/lib/lesson/schemas';

import { getLessonAvailableSlotsAction } from '../../lib/actions/slots';
import { parseLessonSourceKey } from '../../lib/lesson-source';
import type {
    LessonScheduleFormData,
    LessonScheduleFormInput,
} from '../../lib/schemas';

type LessonScheduleForm = UseFormReturn<
    LessonScheduleFormInput,
    unknown,
    LessonScheduleFormData
>;

interface LessonAvailableSlotsPickerProps {
    form: LessonScheduleForm;
    schoolSlug: string;
}

type SlotsStatus = 'idle' | 'loading' | 'success' | 'error';

interface SlotsState {
    status: SlotsStatus;
    days: LessonAvailableSlotDay[];
    message: string;
}

interface SlotsRequest {
    instructorUuid: string;
    lessonDate: string;
    dateTo: string;
    durationMinutes: number;
    vehicleUuid?: string;
    enrollmentUuid?: string;
    drivingHourBalanceUuid?: string;
}

interface CachedSlotsState {
    requestKey: string;
    state: SlotsState;
}

const INITIAL_SLOTS_STATE: SlotsState = {
    status: 'idle',
    days: [],
    message:
        'Wybierz instruktora, datę i długość jazdy, aby zobaczyć wolne godziny.',
};

const LOADING_SLOTS_STATE: SlotsState = {
    status: 'loading',
    days: [],
    message: 'Szukam wolnych godzin...',
};

const buildSlotsRequestKey = (request: SlotsRequest) => JSON.stringify(request);

const isUuidString = (value: unknown): value is string =>
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        value,
    );

const normalizeDuration = (value: unknown): number | null => {
    const duration = typeof value === 'number' ? value : Number(value);

    if (!Number.isInteger(duration) || duration < 30 || duration > 240) {
        return null;
    }

    return duration;
};

export const LessonAvailableSlotsPicker = ({
    form,
    schoolSlug,
}: LessonAvailableSlotsPickerProps) => {
    const [cachedState, setCachedState] = useState<CachedSlotsState | null>(
        null,
    );
    const instructorUuid = useWatch({
        control: form.control,
        name: 'instructorUuid',
    });
    const lessonDate = useWatch({
        control: form.control,
        name: 'lessonDate',
    });
    const durationValue = useWatch({
        control: form.control,
        name: 'durationMinutes',
    });
    const lessonSourceKey = useWatch({
        control: form.control,
        name: 'lessonSourceKey',
    });
    const vehicleUuid = useWatch({
        control: form.control,
        name: 'vehicleUuid',
    });
    const selectedStartTime = useWatch({
        control: form.control,
        name: 'startTime',
    });

    const durationMinutes = useMemo(
        () => normalizeDuration(durationValue),
        [durationValue],
    );

    const lessonSource = useMemo(
        () =>
            typeof lessonSourceKey === 'string'
                ? parseLessonSourceKey(lessonSourceKey)
                : null,
        [lessonSourceKey],
    );
    const enrollmentUuid =
        lessonSource?.type === 'course' && isUuidString(lessonSource.uuid)
            ? lessonSource.uuid
            : undefined;
    const drivingHourBalanceUuid =
        lessonSource?.type === 'balance' && isUuidString(lessonSource.uuid)
            ? lessonSource.uuid
            : undefined;

    const slotsRequest = useMemo<SlotsRequest | null>(() => {
        if (
            !instructorUuid ||
            !isIsoDateString(lessonDate) ||
            !durationMinutes
        ) {
            return null;
        }

        return {
            instructorUuid,
            lessonDate,
            dateTo: getLessonSlotsDateTo(lessonDate),
            durationMinutes,
            vehicleUuid: isUuidString(vehicleUuid) ? vehicleUuid : undefined,
            enrollmentUuid,
            drivingHourBalanceUuid,
        };
    }, [
        drivingHourBalanceUuid,
        durationMinutes,
        enrollmentUuid,
        instructorUuid,
        lessonDate,
        vehicleUuid,
    ]);
    const slotsRequestKey = slotsRequest
        ? buildSlotsRequestKey(slotsRequest)
        : null;
    const state = !slotsRequest
        ? INITIAL_SLOTS_STATE
        : cachedState?.requestKey === slotsRequestKey
          ? cachedState.state
          : LOADING_SLOTS_STATE;

    useEffect(() => {
        if (!slotsRequest || !slotsRequestKey) return;

        let active = true;

        void getLessonAvailableSlotsAction({
            schoolSlug,
            ...slotsRequest,
        })
            .then((result) => {
                if (!active) return;

                if (!result.success) {
                    setCachedState({
                        requestKey: slotsRequestKey,
                        state: {
                            status: 'error',
                            days: [],
                            message: result.message,
                        },
                    });
                    return;
                }

                const days = result.data.days;
                setCachedState({
                    requestKey: slotsRequestKey,
                    state: {
                        status: 'success',
                        days,
                        message: getLessonAvailableSlotsMessage(
                            days,
                            slotsRequest.durationMinutes,
                            slotsRequest.lessonDate,
                        ),
                    },
                });
            })
            .catch(() => {
                if (!active) return;

                setCachedState({
                    requestKey: slotsRequestKey,
                    state: {
                        status: 'error',
                        days: [],
                        message: 'Nie udało się pobrać wolnych terminów.',
                    },
                });
            });

        return () => {
            active = false;
        };
    }, [schoolSlug, slotsRequest, slotsRequestKey]);

    const visibleDays = useMemo(
        () =>
            isIsoDateString(lessonDate)
                ? getVisibleLessonAvailableSlotDays(state.days, lessonDate)
                : [],
        [lessonDate, state.days],
    );

    const selectSlot = (
        slot: LessonAvailableSlot,
        day: LessonAvailableSlotDay,
    ) => {
        form.setValue('lessonDate', day.date, {
            shouldDirty: true,
            shouldTouch: true,
            shouldValidate: true,
        });
        form.setValue('startTime', slot.startTime, {
            shouldDirty: true,
            shouldTouch: true,
            shouldValidate: true,
        });
    };

    const isLoading = state.status === 'loading';

    return (
        <section className="border-border bg-muted/40 space-y-3 rounded-md border p-4 sm:col-span-2">
            <div className="flex items-start gap-3">
                <span className="bg-card text-foreground mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full">
                    {isLoading ? (
                        <Spinner />
                    ) : (
                        <CalendarClock className="size-4" aria-hidden="true" />
                    )}
                </span>
                <div className="min-w-0 space-y-1">
                    <p className="text-foreground font-bold">Wolne godziny</p>
                    <p className="text-muted-foreground text-sm">
                        {state.message}
                    </p>
                </div>
            </div>

            {visibleDays.length > 0 && (
                <div className="space-y-3">
                    {visibleDays.map((day) => (
                        <div
                            key={day.date}
                            className="border-border bg-card space-y-3 rounded-lg border p-3"
                        >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <div className="space-y-1">
                                    <p className="text-foreground font-bold">
                                        {formatLessonSlotDayLabel(day.date)}
                                    </p>
                                    <p className="text-muted-foreground text-xs">
                                        {day.date === lessonDate
                                            ? 'Wybrana data'
                                            : 'Najbliższy dzień z wolnymi godzinami'}
                                    </p>
                                </div>
                                <span className="bg-muted text-foreground rounded-full px-3 py-1 text-xs">
                                    {formatLessonSlotsCount(day.slots.length)}
                                </span>
                            </div>

                            {day.slots.length > 0 ? (
                                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                    {day.slots.map((slot) => {
                                        const selected =
                                            selectedStartTime ===
                                                slot.startTime &&
                                            lessonDate === day.date;

                                        return (
                                            <Button
                                                key={`${day.date}-${slot.startsAt}-${slot.endsAt}`}
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                className={cn(
                                                    'w-full justify-between px-4',
                                                    selected &&
                                                        'text-info-text border-blue-600 bg-blue-600/10',
                                                )}
                                                onClick={() =>
                                                    selectSlot(slot, day)
                                                }
                                            >
                                                <span>{slot.startTime}</span>
                                                <span className="text-muted-foreground">
                                                    do {slot.endTime}
                                                </span>
                                            </Button>
                                        );
                                    })}
                                </div>
                            ) : (
                                <p className="border-border bg-muted/40 text-muted-foreground rounded-lg border border-dashed px-3 py-2 text-sm">
                                    {describeEmptySlotDay(day)}
                                </p>
                            )}
                        </div>
                    ))}
                </div>
            )}

            <p className="text-muted-foreground text-xs">
                Lista uwzględnia wybranego instruktora, kursanta i pojazd.
                Kliknięcie w godzinę uzupełni datę i pole rozpoczęcia. W razie
                potrzeby nadal możesz wpisać godzinę ręcznie.
            </p>
        </section>
    );
};
