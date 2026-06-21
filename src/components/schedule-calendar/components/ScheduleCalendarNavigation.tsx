'use client';

import { useEffect, useState } from 'react';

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
    desktopStepDays?: number;
    mobileStepDays?: number;
}

const getNavigationUnitLabel = (stepDays: number) =>
    Math.abs(stepDays) === 1 ? 'dzień' : 'zakres';

/**
 * URL-aware date navigation embedded in the reusable schedule calendar.
 *
 * Calendar pages use server components to load events for the selected range.
 * This client component changes only the date query parameter and preserves all
 * other filters, such as the selected instructor. The selected day and week are
 * rendered between icon-only chevrons so users can immediately understand what
 * the previous and next actions affect without extra helper copy.
 */
export const ScheduleCalendarNavigation = ({
    selectedDate,
    selectedDayLabel,
    weekRangeLabel,
    dateParamName = 'dzien',
    desktopStepDays = 7,
    mobileStepDays = 1,
}: ScheduleCalendarNavigationProps) => {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [open, setOpen] = useState(false);
    const [isMobileTimeline, setIsMobileTimeline] = useState(false);
    const selectedDay = parseScheduleCalendarDate(selectedDate);
    const stepDays = isMobileTimeline ? mobileStepDays : desktopStepDays;
    const navigationUnitLabel = getNavigationUnitLabel(stepDays);

    useEffect(() => {
        const mediaQuery = window.matchMedia('(max-width: 767px)');
        const syncTimelineMode = () => {
            setIsMobileTimeline(mediaQuery.matches);
        };

        syncTimelineMode();
        mediaQuery.addEventListener('change', syncTimelineMode);

        return () => {
            mediaQuery.removeEventListener('change', syncTimelineMode);
        };
    }, []);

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
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 sm:max-w-xl sm:flex-1">
                    <Button
                        type="button"
                        variant="outline"
                        size="circle"
                        className="size-10 shrink-0"
                        onClick={() => moveSelectedDate(-stepDays)}
                        aria-label={`Poprzedni ${navigationUnitLabel}`}
                    >
                        <ChevronLeft className="size-4" aria-hidden="true" />
                    </Button>

                    <div className="min-w-0 text-center">
                        <p className="truncate text-sm font-bold sm:text-base">
                            {weekRangeLabel}
                        </p>
                        <p className="text-muted-foreground truncate text-xs sm:text-sm">
                            {selectedDayLabel}
                        </p>
                    </div>

                    <Button
                        type="button"
                        variant="outline"
                        size="circle"
                        className="size-10 shrink-0"
                        onClick={() => moveSelectedDate(stepDays)}
                        aria-label={`Następny ${navigationUnitLabel}`}
                    >
                        <ChevronRight className="size-4" aria-hidden="true" />
                    </Button>
                </div>

                <div className="grid grid-cols-[1fr_auto] gap-2 sm:flex sm:items-center sm:justify-end">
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
                                size="circle"
                                className="size-10"
                                aria-label="Wybierz dzień z kalendarza"
                            >
                                <CalendarDays
                                    className="size-4"
                                    aria-hidden="true"
                                />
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
                </div>
            </div>
        </div>
    );
};
