'use client';

import { useActionState, useMemo, useState } from 'react';

import { Clock3, PlusCircle } from 'lucide-react';

import { DatePicker } from '@/components/date-picker';
import { SingleSelect } from '@/components/select';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import type { SchoolCalendarInstructor } from '../../../lib/calendar-schemas';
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

const getSlotSummary = (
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

interface BookableSlotsManagerProps {
    schoolUuid: string;
    selectedDate: string;
    selectedInstructorUuid?: string;
    instructors: SchoolCalendarInstructor[];
}

export const BookableSlotsManager = ({
    schoolUuid,
    selectedDate,
    selectedInstructorUuid,
    instructors,
}: BookableSlotsManagerProps) => {
    const defaultInstructorUuid =
        selectedInstructorUuid ??
        instructors.find((instructor) => instructor.isCurrentUser)?.uuid ??
        instructors[0]?.uuid ??
        '';
    const [date, setDate] = useState(selectedDate);
    const [instructorUuid, setInstructorUuid] = useState(defaultInstructorUuid);
    const [startTime, setStartTime] = useState('08:00');
    const [endTime, setEndTime] = useState('10:00');
    const [durationMinutes, setDurationMinutes] = useState('60');
    const [state, formAction, pending] = useActionState(
        createBookableSlotsAction,
        initialState,
    );

    useFormStateToast(state);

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
    const slotSummary = getSlotSummary(
        startTime,
        endTime,
        durationMinutes,
    );

    return (
        <Card>
            <CardHeader>
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="space-y-1">
                        <CardTitle>Podziel czas na sloty</CardTitle>
                        <CardDescription>
                            Wystawiaj kursantom konkretne bloki do rezerwacji.
                            Zakres musi dzielić się równo, żeby nie zostawiać
                            pustych przerw w grafiku instruktora.
                        </CardDescription>
                    </div>
                    <div className="text-muted-foreground flex items-center gap-2 text-sm">
                        <Clock3 className="size-4" aria-hidden="true" />
                        {slotSummary}
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <form
                    action={formAction}
                    className="grid gap-4 lg:grid-cols-2 xl:grid-cols-6 xl:items-end"
                >
                    <input type="hidden" name="schoolUuid" value={schoolUuid} />
                    <input
                        type="hidden"
                        name="instructorUuid"
                        value={instructorUuid}
                    />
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
                        <Label htmlFor="bookable-slot-start">Od</Label>
                        <Input
                            id="bookable-slot-start"
                            name="startTime"
                            type="time"
                            value={startTime}
                            onChange={(event) =>
                                setStartTime(event.target.value)
                            }
                            required
                        />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="bookable-slot-end">Do</Label>
                        <Input
                            id="bookable-slot-end"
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
                        <Label htmlFor="bookable-slot-note">Notatka</Label>
                        <Input
                            id="bookable-slot-note"
                            name="note"
                            placeholder="np. poranny blok"
                        />
                    </div>

                    <Button
                        type="submit"
                        disabled={pending || !instructorUuid}
                        className="w-full xl:w-auto"
                    >
                        <PlusCircle className="size-4" aria-hidden="true" />
                        Dodaj sloty
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
};
