'use client';

import { useState } from 'react';

import { pl } from 'date-fns/locale';
import {
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    RotateCcw,
} from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';

import {
    addScheduleCalendarDays,
    formatScheduleCalendarDateParam,
    parseScheduleCalendarDate,
} from '../date';

interface ScheduleCalendarNavigationProps {
    selectedDate: string;
    selectedDayLabel: string;
    weekRangeLabel: string;
    dateParamName?: string;
    stepDays?: number;
}

/**
 * URL-aware date navigation embedded in the reusable schedule calendar.
 *
 * Calendar pages use server components to load events for the selected range.
 * This client component changes only the date query parameter and preserves all
 * other filters, such as the selected instructor. The surrounding route then
 * reloads the correct server-side calendar range.
 */
export const ScheduleCalendarNavigation = ({
    selectedDate,
    selectedDayLabel,
    weekRangeLabel,
    dateParamName = 'dzien',
    stepDays = 7,
}: ScheduleCalendarNavigationProps) => {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [open, setOpen] = useState(false);
    const selectedDay = parseScheduleCalendarDate(selectedDate);

    const updateSelectedDate = (date: Date) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set(dateParamName, formatScheduleCalendarDateParam(date));
        router.push(`${pathname}?${params.toString()}`);
        setOpen(false);
    };

    const moveSelectedDate = (days: number) => {
        updateSelectedDate(addScheduleCalendarDays(selectedDay, days));
    };

    return (
        <div className="rounded-2xl border bg-card p-3 shadow-sm sm:p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-0.5">
                    <p className="text-sm font-bold">{weekRangeLabel}</p>
                    <p className="text-muted-foreground text-xs">
                        Na telefonie pokazujemy wybrany dzień:{' '}
                        {selectedDayLabel}.
                    </p>
                </div>

                <div className="grid grid-cols-[1fr_auto_auto_auto] gap-2 sm:flex sm:items-center sm:justify-end">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => moveSelectedDate(-stepDays)}
                        aria-label="Poprzedni zakres"
                    >
                        <ChevronLeft className="size-4" aria-hidden="true" />
                        <span className="hidden sm:inline">Poprzedni</span>
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => updateSelectedDate(new Date())}
                    >
                        <RotateCcw className="size-4" aria-hidden="true" />
                        Dzisiaj
                    </Button>
                    <Popover open={open} onOpenChange={setOpen}>
                        <PopoverTrigger asChild>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                aria-label="Wybierz dzień z kalendarza"
                            >
                                <CalendarDays
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                <span className="hidden sm:inline">
                                    Wybierz dzień
                                </span>
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent
                            align="end"
                            sideOffset={8}
                            className="w-auto p-0"
                        >
                            <Calendar
                                mode="single"
                                selected={selectedDay}
                                defaultMonth={selectedDay}
                                onSelect={(date) => {
                                    if (date) updateSelectedDate(date);
                                }}
                                locale={pl}
                            />
                        </PopoverContent>
                    </Popover>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => moveSelectedDate(stepDays)}
                        aria-label="Następny zakres"
                    >
                        <span className="hidden sm:inline">Następny</span>
                        <ChevronRight className="size-4" aria-hidden="true" />
                    </Button>
                </div>
            </div>
        </div>
    );
};
