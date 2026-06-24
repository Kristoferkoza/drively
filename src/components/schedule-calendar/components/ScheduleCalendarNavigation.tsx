'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { pl } from 'date-fns/locale';
import {
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    RotateCcw,
} from 'lucide-react';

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
        <div className="overflow-hidden rounded-2xl border border-blue-600/10 bg-card shadow-sm">
            <div className="h-1 bg-linear-to-r from-blue-600 via-secondary to-green-600" />
            <div className="p-3 sm:p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 lg:max-w-2xl lg:flex-1">
                        <Button
                            type="button"
                            variant="outline"
                            size="circle"
                            className="size-10 shrink-0 shadow-xs"
                            onClick={() => moveSelectedDate(-stepDays)}
                            aria-label={`Poprzedni ${navigationUnitLabel}`}
                        >
                            <ChevronLeft
                                className="size-4"
                                aria-hidden="true"
                            />
                        </Button>

                        <div className="min-w-0 rounded-xl bg-blue-100/45 px-3 py-2 text-center ring-1 ring-blue-600/10">
                            <p className="text-xxs font-bold uppercase tracking-wide text-blue-600">
                                Zakres tygodnia
                            </p>
                            <p className="truncate text-base font-bold leading-tight sm:text-lg">
                                {weekRangeLabel}
                            </p>
                            <p className="truncate text-xs text-muted-foreground sm:text-sm">
                                Wybrany dzień: {selectedDayLabel}
                            </p>
                        </div>

                        <Button
                            type="button"
                            variant="outline"
                            size="circle"
                            className="size-10 shrink-0 shadow-xs"
                            onClick={() => moveSelectedDate(stepDays)}
                            aria-label={`Następny ${navigationUnitLabel}`}
                        >
                            <ChevronRight
                                className="size-4"
                                aria-hidden="true"
                            />
                        </Button>
                    </div>

                    <div className="grid grid-cols-[1fr_auto] gap-2 sm:flex sm:items-center sm:justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="shadow-xs"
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
                                    className="size-10 shadow-xs"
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
                                className="w-auto overflow-hidden rounded-2xl p-0 shadow-lg"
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
        </div>
    );
};
