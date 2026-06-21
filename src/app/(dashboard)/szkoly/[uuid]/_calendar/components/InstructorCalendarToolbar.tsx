'use client';

import { usePathname, useRouter } from 'next/navigation';

import {
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    RotateCcw,
} from 'lucide-react';

import { DatePicker } from '@/components/date-picker';
import {
    addScheduleCalendarDays,
    formatScheduleCalendarDateParam,
    parseScheduleCalendarDate,
} from '@/components/schedule-calendar/date';
import { SingleSelect } from '@/components/select';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

import type { SchoolCalendarInstructor } from '../../lib/calendar-schemas';

interface InstructorCalendarToolbarProps {
    selectedDate: string;
    selectedInstructorUuid?: string;
    instructors: SchoolCalendarInstructor[];
}

export const InstructorCalendarToolbar = ({
    selectedDate,
    selectedInstructorUuid,
    instructors,
}: InstructorCalendarToolbarProps) => {
    const router = useRouter();
    const pathname = usePathname();

    const setParams = (next: {
        date?: string;
        instructorUuid?: string | null;
    }) => {
        const params = new URLSearchParams();
        params.set('dzien', next.date ?? selectedDate);

        const instructorUuid =
            next.instructorUuid === undefined
                ? selectedInstructorUuid
                : next.instructorUuid;

        if (instructorUuid) {
            params.set('instruktor', instructorUuid);
        }

        router.push(`${pathname}?${params.toString()}`);
    };

    const moveSelectedDate = (days: number) => {
        const date = parseScheduleCalendarDate(selectedDate);
        setParams({
            date: formatScheduleCalendarDateParam(
                addScheduleCalendarDays(date, days),
            ),
        });
    };

    const defaultInstructorUuid =
        selectedInstructorUuid ??
        instructors.find((instructor) => instructor.isCurrentUser)?.uuid ??
        instructors[0]?.uuid ??
        '';
    const instructorOptions = instructors.map((instructor) => ({
        value: instructor.uuid,
        label: instructor.isCurrentUser
            ? `${instructor.name} · mój grafik`
            : instructor.name,
    }));

    return (
        <div className="bg-card flex flex-col gap-3 rounded-2xl p-4 shadow-sm lg:flex-row lg:items-end lg:justify-between">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,220px)_minmax(0,280px)] lg:flex-1">
                <div className="grid gap-2">
                    <Label htmlFor="calendar-selected-date">Dzień</Label>
                    <DatePicker
                        id="calendar-selected-date"
                        value={selectedDate}
                        onValueChange={(value) => setParams({ date: value })}
                        placeholder="Wybierz dzień"
                        triggerClassName="w-full"
                    />
                </div>

                <SingleSelect
                    label="Instruktor"
                    value={defaultInstructorUuid}
                    onValueChange={(value: string) =>
                        setParams({ instructorUuid: value })
                    }
                    options={instructorOptions}
                    showClearOption={false}
                    containerClassName="min-w-0"
                    triggerClassName="min-w-0 overflow-hidden"
                />
            </div>

            <div className="grid grid-cols-3 gap-2 sm:flex sm:justify-end">
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => moveSelectedDate(-7)}
                    aria-label="Poprzedni tydzień"
                >
                    <ChevronLeft className="size-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Tydzień</span>
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                        setParams({ date: formatScheduleCalendarDateParam(new Date()) })
                    }
                >
                    <RotateCcw className="size-4" aria-hidden="true" />
                    Dzisiaj
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => moveSelectedDate(7)}
                    aria-label="Następny tydzień"
                >
                    <span className="hidden sm:inline">Tydzień</span>
                    <ChevronRight className="size-4" aria-hidden="true" />
                </Button>
            </div>

            <p className="text-muted-foreground flex items-center gap-2 text-sm lg:hidden">
                <CalendarDays className="size-4" aria-hidden="true" />
                Na telefonie pokazujemy dzień. Szerszy ekran pokazuje cały
                tydzień.
            </p>
        </div>
    );
};
