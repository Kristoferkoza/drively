'use client';

import { useActionState, useMemo, useState } from 'react';

import { PlusCircle } from 'lucide-react';

import { DatePicker } from '@/components/date-picker';
import { SingleSelect } from '@/components/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import type { SchoolCalendarInstructor } from '../../lib/calendar-schemas';
import { createBookableSlotsAction } from '../lib/actions';

const durationOptions = [
    { value: '60', label: '60 minut' },
    { value: '90', label: '90 minut' },
    { value: '120', label: '120 minut' },
];

const initialState = { success: false };

const timeToMinutes = (value: string): number | null => {
    const [hour, minute] = value.split(':').map(Number);
    if (!Number.isFinite(hour) || !Number.isFinite(minute)) return null;
    return hour * 60 + minute;
};

export const getBookableSlotSummary = (
    startTime: string,
    endTime: string,
    durationMinutes: string,
) => {
    const start = timeToMinutes(startTime);
    const end = timeToMinutes(endTime);
    const duration = Number(durationMinutes);

    if (start === null || end === null || end <= start || !duration) {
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

    return `Zostaną dodane ${count} sloty rezerwacyjne.`;
};

interface BookableSlotsFormProps {
    onSuccess?: () => void;
    schoolUuid: string;
    selectedDate: string;
    selectedInstructorUuid?: string;
    instructors: SchoolCalendarInstructor[];
    defaultStartTime?: string;
    defaultEndTime?: string;
    submitLabel?: string;
    layout?: 'card' | 'dialog';
}

/**
 * Shared form for creating instructor bookable lesson slots.
 *
 * The same workflow is available from the management card and from empty cells
 * in the visual calendar. Keeping the state and server action in one component
 * prevents the two entry points from drifting apart as slot validation evolves.
 */
export const BookableSlotsForm = ({
    schoolUuid,
    selectedDate,
    selectedInstructorUuid,
    instructors,
    defaultStartTime = '08:00',
    defaultEndTime = '10:00',
    submitLabel = 'Dodaj sloty',
    layout = 'card',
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
    const [durationMinutes, setDurationMinutes] = useState('60');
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
    const slotSummary = getBookableSlotSummary(
        startTime,
        endTime,
        durationMinutes,
    );

    return (
        <form
            action={formAction}
            className={
                layout === 'dialog'
                    ? 'grid gap-4'
                    : 'grid gap-4 lg:grid-cols-2 xl:grid-cols-6 xl:items-end'
            }
        >
            <input type="hidden" name="schoolUuid" value={schoolUuid} />
            <input type="hidden" name="instructorUuid" value={instructorUuid} />
            <input type="hidden" name="date" value={date} />
            <input
                type="hidden"
                name="durationMinutes"
                value={durationMinutes}
            />

            <div className="grid gap-2">
                <Label htmlFor={`bookable-slot-date-${layout}`}>Dzień</Label>
                <DatePicker
                    id={`bookable-slot-date-${layout}`}
                    value={date}
                    onValueChange={setDate}
                    placeholder="Wybierz dzień"
                    triggerClassName="w-full"
                />
            </div>

            <SingleSelect
                label="Instruktor"
                value={instructorUuid}
                onValueChange={setInstructorUuid}
                options={instructorOptions}
                showClearOption={false}
                containerClassName="min-w-0"
                triggerClassName="min-w-0 overflow-hidden"
            />

            <div className="grid gap-2">
                <Label htmlFor={`bookable-slot-start-${layout}`}>Od</Label>
                <Input
                    id={`bookable-slot-start-${layout}`}
                    name="startTime"
                    type="time"
                    value={startTime}
                    onChange={(event) => setStartTime(event.target.value)}
                    required
                />
            </div>

            <div className="grid gap-2">
                <Label htmlFor={`bookable-slot-end-${layout}`}>Do</Label>
                <Input
                    id={`bookable-slot-end-${layout}`}
                    name="endTime"
                    type="time"
                    value={endTime}
                    onChange={(event) => setEndTime(event.target.value)}
                    required
                />
            </div>

            <SingleSelect
                label="Długość"
                value={durationMinutes}
                onValueChange={setDurationMinutes}
                options={durationOptions}
                showClearOption={false}
            />

            <div className="grid gap-2">
                <Label htmlFor={`bookable-slot-note-${layout}`}>Notatka</Label>
                <Input
                    id={`bookable-slot-note-${layout}`}
                    name="note"
                    placeholder="np. poranny blok"
                />
            </div>

            <div className="space-y-2 xl:col-span-2">
                <p className="text-muted-foreground text-sm">{slotSummary}</p>
                <Button
                    type="submit"
                    disabled={pending || !instructorUuid}
                    className="w-full xl:w-auto"
                >
                    <PlusCircle className="size-4" aria-hidden="true" />
                    {submitLabel}
                </Button>
            </div>
        </form>
    );
};
