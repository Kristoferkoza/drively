'use client';

import { useActionState, useMemo, useState } from 'react';

import { Info, PlusCircle } from 'lucide-react';

import { DatePicker } from '@/components/date-picker';
import { TimeInput } from '@/components/inputs/TimeInput';
import { SearchableSelect, SingleSelect } from '@/components/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { cn } from '@/lib/cn';
import { isTimeHHmm, timeToMinutes } from '@/lib/time';
import { formatCountPl } from '@/utils/pluralizePl';

import type {
    SchoolCalendarEvent,
    SchoolCalendarInstructor,
} from '../../lib/calendar-schemas';
import { createBookableSlotsAction } from '../lib/actions';
import {
    getBookableSlotAvailabilityStatus,
    type BookableSlotAvailabilityStatusKind,
} from './bookable-slot-availability';
import {
    bookableSlotDurationOptions,
    getDefaultBookableSlotDuration,
} from './bookable-slot-duration';
import { getCalendarInstructorName } from './calendar-instructor-context';

const initialState = { success: false };

const availabilityStatusStyles: Record<
    BookableSlotAvailabilityStatusKind,
    string
> = {
    success: 'border-green-600/25 bg-green-600/10 text-success-text',
    warning: 'border-yellow-500/30 bg-yellow-500/12 text-warning-text',
    destructive: 'border-red-600/25 bg-red-600/10 text-danger-text',
    muted: 'border-border bg-muted/40 text-muted-foreground',
};

const getBookableSlotSummary = (
    startTime: string,
    endTime: string,
    durationMinutes: string,
) => {
    const isValidRangeInput = isTimeHHmm(startTime) && isTimeHHmm(endTime);
    const duration = Number(durationMinutes);

    if (!isValidRangeInput || !duration) {
        return 'Wybierz poprawny zakres godzin.';
    }

    const start = timeToMinutes(startTime);
    const end = timeToMinutes(endTime);

    if (end <= start) {
        return 'Wybierz poprawny zakres godzin.';
    }

    const total = end - start;
    if (total < duration) {
        return 'Zakres jest krótszy niż wybrana długość slotu.';
    }

    if (total % duration !== 0) {
        return 'Zakres zostawi pustą przerwę. Zmień koniec albo długość slotu.';
    }

    const count = total / duration;
    if (count === 1) return 'Zostanie dodany 1 slot rezerwacyjny.';

    return `Zostaną dodane ${formatCountPl(count, {
        one: 'slot rezerwacyjny',
        few: 'sloty rezerwacyjne',
        many: 'slotów rezerwacyjnych',
    })}.`;
};

interface BookableSlotsFormProps {
    onSuccess?: () => void;
    schoolSlug: string;
    selectedDate: string;
    selectedInstructorUuid?: string;
    instructors: SchoolCalendarInstructor[];
    calendarEvents?: readonly SchoolCalendarEvent[];
    calendarInstructorUuid?: string;
    defaultStartTime?: string;
    defaultEndTime?: string;
}

/**
 * Shared form for creating instructor bookable lesson slots.
 *
 * The form is now used only inside the empty-cell creation dialog. Keeping
 * the state and server action in one component prevents slot validation and
 * success handling from drifting across future calendar entry points.
 */
export const BookableSlotsForm = ({
    schoolSlug,
    selectedDate,
    selectedInstructorUuid,
    instructors,
    calendarEvents = [],
    calendarInstructorUuid,
    defaultStartTime = '08:00',
    defaultEndTime = '10:00',
    onSuccess,
}: BookableSlotsFormProps) => {
    const defaultInstructorUuid =
        selectedInstructorUuid ??
        instructors.find((instructor) => instructor.isCurrentUser)?.uuid ??
        instructors[0]?.uuid ??
        '';
    const [date, setDate] = useState(selectedDate);
    const [instructorUuid, setInstructorUuid] = useState(defaultInstructorUuid);
    const [startTime, setStartTime] = useState(defaultStartTime);
    const [endTime, setEndTime] = useState(defaultEndTime);
    const [durationMinutes, setDurationMinutes] = useState(() =>
        getDefaultBookableSlotDuration(defaultStartTime, defaultEndTime),
    );
    const [state, formAction, pending] = useActionState(
        createBookableSlotsAction,
        initialState,
    );

    useFormStateToast(state, { onSuccess });

    const instructorOptions = useMemo(
        () =>
            instructors.map((instructor) => ({
                value: instructor.uuid,
                label: instructor.isCurrentUser
                    ? `${instructor.name} · mój grafik`
                    : instructor.name,
            })),
        [instructors],
    );
    const lockedInstructorName = getCalendarInstructorName(
        instructors,
        selectedInstructorUuid,
    );
    const isInstructorLocked = Boolean(
        selectedInstructorUuid && lockedInstructorName,
    );
    const selectedInstructorName =
        lockedInstructorName ||
        getCalendarInstructorName(instructors, instructorUuid) ||
        'Wybrany instruktor';
    const slotSummary = getBookableSlotSummary(
        startTime,
        endTime,
        durationMinutes,
    );
    const availabilityStatus = getBookableSlotAvailabilityStatus({
        calendarEvents,
        calendarInstructorUuid,
        selectedInstructorUuid: instructorUuid,
        date,
        startTime,
        endTime,
    });

    return (
        <form action={formAction} className="grid gap-4">
            <input type="hidden" name="schoolSlug" value={schoolSlug} />
            <input type="hidden" name="instructorUuid" value={instructorUuid} />
            <input type="hidden" name="date" value={date} />
            <input
                type="hidden"
                name="durationMinutes"
                value={durationMinutes}
            />

            <div className="grid gap-2">
                <Label htmlFor="bookable-slot-date">Dzień</Label>
                <DatePicker
                    id="bookable-slot-date"
                    value={date}
                    onValueChange={setDate}
                    placeholder="Wybierz dzień"
                    triggerClassName="w-full"
                />
            </div>

            {isInstructorLocked ? (
                <div className="bg-muted/40 rounded-lg border px-4 py-3 text-sm">
                    <div className="flex items-start gap-3">
                        <Info
                            className="text-muted-foreground mt-0.5 size-4 shrink-0"
                            aria-hidden="true"
                        />
                        <div className="min-w-0 space-y-1">
                            <p className="font-bold">Instruktor</p>
                            <p className="truncate">{selectedInstructorName}</p>
                            <p className="text-muted-foreground">
                                Slot zostanie dodany do grafiku instruktora
                                aktualnie wybranego w kalendarzu. Zmień filtr
                                nad kalendarzem, żeby pracować na innym
                                instruktorze.
                            </p>
                        </div>
                    </div>
                </div>
            ) : (
                <SearchableSelect
                    label="Instruktor"
                    value={instructorUuid}
                    onValueChange={setInstructorUuid}
                    options={instructorOptions}
                    searchPlaceholder="Szukaj instruktora"
                    emptyText="Nie znaleźliśmy takiego instruktora."
                    showClearOption={false}
                    containerClassName="min-w-0"
                    triggerClassName="min-w-0 overflow-hidden"
                />
            )}

            <div className="grid gap-2">
                <Label htmlFor="bookable-slot-start">Od</Label>
                <TimeInput
                    id="bookable-slot-start"
                    name="startTime"
                    value={startTime}
                    onChange={(event) => setStartTime(event.target.value)}
                    required
                />
            </div>

            <div className="grid gap-2">
                <Label htmlFor="bookable-slot-end">Do</Label>
                <TimeInput
                    id="bookable-slot-end"
                    name="endTime"
                    value={endTime}
                    onChange={(event) => setEndTime(event.target.value)}
                    required
                />
            </div>

            <SingleSelect
                label="Długość"
                value={durationMinutes}
                onValueChange={setDurationMinutes}
                options={bookableSlotDurationOptions}
                showClearOption={false}
            />

            <div
                className={cn(
                    'rounded-md border px-4 py-3 text-sm',
                    availabilityStatusStyles[availabilityStatus.kind],
                )}
            >
                <p className="font-bold">{availabilityStatus.title}</p>
                <p>{availabilityStatus.description}</p>
            </div>

            <div className="grid gap-2">
                <Label htmlFor="bookable-slot-note">Notatka</Label>
                <Input
                    id="bookable-slot-note"
                    name="note"
                    placeholder="np. poranny blok"
                />
            </div>

            <div className="space-y-2">
                <p className="text-muted-foreground text-sm">{slotSummary}</p>
                <Button
                    type="submit"
                    icon={PlusCircle}
                    disabled={pending || !instructorUuid}
                    className="w-full sm:w-auto"
                >
                    Dodaj slot
                </Button>
            </div>
        </form>
    );
};
