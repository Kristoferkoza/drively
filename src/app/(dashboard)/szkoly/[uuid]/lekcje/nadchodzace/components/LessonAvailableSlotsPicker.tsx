import { useEffect, useMemo, useState } from 'react';

import { CalendarClock } from 'lucide-react';
import type { UseFormReturn } from 'react-hook-form';
import { useWatch } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/cn';
import type { LessonAvailableSlot } from '@/lib/lesson/schemas';

import { getLessonAvailableSlotsAction } from '../../lib/actions';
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
    schoolUuid: string;
}

type SlotsStatus = 'idle' | 'loading' | 'success' | 'error';

interface SlotsState {
    status: SlotsStatus;
    slots: LessonAvailableSlot[];
    message: string;
}

const INITIAL_SLOTS_STATE: SlotsState = {
    status: 'idle',
    slots: [],
    message: 'Wybierz instruktora, datę i długość jazdy, aby zobaczyć wolne godziny.',
};

const isIsoDate = (value: unknown): value is string =>
    typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);

const normalizeDuration = (value: unknown): number | null => {
    const duration = typeof value === 'number' ? value : Number(value);

    if (!Number.isInteger(duration) || duration < 30 || duration > 240) {
        return null;
    }

    return duration;
};

const getAvailableSlotsMessage = (
    slots: LessonAvailableSlot[],
    durationMinutes: number,
): string => {
    if (slots.length === 0) {
        return 'Brak wolnych godzin dla wybranego dnia. Możesz zmienić datę, instruktora albo wpisać godzinę ręcznie.';
    }

    if (slots.length === 1) {
        return `Znaleziono 1 wolną godzinę dla jazdy ${durationMinutes} min.`;
    }

    return `Znaleziono ${slots.length} wolnych godzin dla jazdy ${durationMinutes} min.`;
};

export const LessonAvailableSlotsPicker = ({
    form,
    schoolUuid,
}: LessonAvailableSlotsPickerProps) => {
    const [state, setState] = useState<SlotsState>(INITIAL_SLOTS_STATE);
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
    const selectedStartTime = useWatch({
        control: form.control,
        name: 'startTime',
    });

    const durationMinutes = useMemo(
        () => normalizeDuration(durationValue),
        [durationValue],
    );

    useEffect(() => {
        if (!instructorUuid || !isIsoDate(lessonDate) || !durationMinutes) {
            setState(INITIAL_SLOTS_STATE);
            return;
        }

        let active = true;
        setState({
            status: 'loading',
            slots: [],
            message: 'Szukam wolnych godzin...',
        });

        void getLessonAvailableSlotsAction({
            schoolUuid,
            instructorUuid,
            lessonDate,
            durationMinutes,
        })
            .then((result) => {
                if (!active) return;

                if (!result.success) {
                    setState({
                        status: 'error',
                        slots: [],
                        message: result.message,
                    });
                    return;
                }

                const slots = result.data.days[0]?.slots ?? [];
                setState({
                    status: 'success',
                    slots,
                    message: getAvailableSlotsMessage(slots, durationMinutes),
                });
            })
            .catch(() => {
                if (!active) return;

                setState({
                    status: 'error',
                    slots: [],
                    message: 'Nie udało się pobrać wolnych terminów.',
                });
            });

        return () => {
            active = false;
        };
    }, [durationMinutes, instructorUuid, lessonDate, schoolUuid]);

    const selectSlot = (slot: LessonAvailableSlot) => {
        form.setValue('startTime', slot.startTime, {
            shouldDirty: true,
            shouldTouch: true,
            shouldValidate: true,
        });
    };

    const isLoading = state.status === 'loading';

    return (
        <section className="space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-4 sm:col-span-2">
            <div className="flex items-start gap-3">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-gray-700">
                    {isLoading ? (
                        <Spinner />
                    ) : (
                        <CalendarClock className="size-4" aria-hidden="true" />
                    )}
                </span>
                <div className="min-w-0 space-y-1">
                    <p className="font-bold text-gray-950">Wolne godziny</p>
                    <p className="text-sm text-gray-600">{state.message}</p>
                </div>
            </div>

            {state.slots.length > 0 && (
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {state.slots.map((slot) => {
                        const selected = selectedStartTime === slot.startTime;

                        return (
                            <Button
                                key={`${slot.startsAt}-${slot.endsAt}`}
                                type="button"
                                variant="outline"
                                size="sm"
                                className={cn(
                                    'w-full justify-between px-4',
                                    selected &&
                                        'border-blue-600 bg-blue-50 text-blue-700',
                                )}
                                onClick={() => selectSlot(slot)}
                            >
                                <span>{slot.startTime}</span>
                                <span className="text-gray-500">
                                    do {slot.endTime}
                                </span>
                            </Button>
                        );
                    })}
                </div>
            )}

            <p className="text-xs text-gray-500">
                Kliknięcie w godzinę uzupełni pole rozpoczęcia. W razie potrzeby
                nadal możesz wpisać godzinę ręcznie.
            </p>
        </section>
    );
};
