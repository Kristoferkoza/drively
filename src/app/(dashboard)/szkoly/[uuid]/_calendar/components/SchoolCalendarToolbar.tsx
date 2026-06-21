'use client';

import { usePathname, useRouter } from 'next/navigation';

import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';

import { DatePicker } from '@/components/date-picker';
import {
    addScheduleCalendarDays,
    formatScheduleCalendarDateParam,
    parseScheduleCalendarDate,
} from '@/components/schedule-calendar/date';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

interface SchoolCalendarToolbarProps {
    selectedDate: string;
}

export const SchoolCalendarToolbar = ({
    selectedDate,
}: SchoolCalendarToolbarProps) => {
    const router = useRouter();
    const pathname = usePathname();

    const setDateParam = (date: string) => {
        const params = new URLSearchParams();
        params.set('dzien', date);
        router.push(`${pathname}?${params.toString()}`);
    };

    const moveSelectedDate = (days: number) => {
        const date = parseScheduleCalendarDate(selectedDate);
        setDateParam(
            formatScheduleCalendarDateParam(
                addScheduleCalendarDays(date, days),
            ),
        );
    };

    return (
        <div className="bg-card flex flex-col gap-3 rounded-2xl p-4 shadow-sm lg:flex-row lg:items-end lg:justify-between">
            <div className="grid gap-2 sm:max-w-64 sm:flex-1">
                <Label htmlFor="school-calendar-selected-date">Dzień</Label>
                <DatePicker
                    id="school-calendar-selected-date"
                    value={selectedDate}
                    onValueChange={setDateParam}
                    placeholder="Wybierz dzień"
                    triggerClassName="w-full"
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
                        setDateParam(
                            formatScheduleCalendarDateParam(new Date()),
                        )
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
        </div>
    );
};
