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
import type { ScheduleCalendarViewParam } from '../types';
import { ScheduleCalendarViewSwitch } from './ScheduleCalendarViewSwitch';

interface ScheduleCalendarNavigationProps {
    selectedDate: string;
    selectedDayLabel: string;
    weekRangeLabel: string;
    dateParamName?: string;
    view: ScheduleCalendarViewParam;
    onSelectView: (view: ScheduleCalendarViewParam) => void;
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
// One day at a time on a single-day view, a whole week on the grid.
const MOBILE_STEP_DAYS = 1;
const DESKTOP_STEP_DAYS = 7;

export const ScheduleCalendarNavigation = ({
    selectedDate,
    selectedDayLabel,
    weekRangeLabel,
    dateParamName = 'dzien',
    view,
    onSelectView,
}: ScheduleCalendarNavigationProps) => {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [open, setOpen] = useState(false);
    const [isMobileTimeline, setIsMobileTimeline] = useState(false);
    const selectedDay = parseScheduleCalendarDate(selectedDate);
    // The chevrons step by what the user is looking at. A single day is on
    // screen either because the viewport is narrow or because the user asked
    // for it, and in both cases jumping a whole week skips six unread days.
    const showsSingleDay = view === 'dzien' || isMobileTimeline;
    const stepDays = showsSingleDay ? MOBILE_STEP_DAYS : DESKTOP_STEP_DAYS;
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
        // A toolbar, not a banner (mockup `docs/design/02-kalendarz.html`, task
        // `L26-AUD-02`). The range used to sit in a tinted box three lines tall
        // with an uppercase "ZAKRES TYGODNIA" label above it - a heading for a
        // value the user can read straight off the grid underneath. The date is
        // context, so it reads as quiet text next to the controls that change
        // it, and the row costs one line instead of a hundred pixels.
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            {/* Below `sm` the range takes its own line: four controls plus a
                date label do not fit 390px, and squeezing them truncated the
                range to "27 lip - …", which is the one thing the row exists to
                say. */}
            {/* In the day view the headline is the day, because that is what
                the grid shows. The swap follows the URL param, not the media
                query: the viewport is unknown during the server render, and a
                label that rewrites itself on mount is worse than one that
                keeps the week range on a narrow screen. */}
            <div className="w-full min-w-0 sm:w-auto sm:flex-1">
                <p className="truncate text-base font-bold tabular-nums">
                    {view === 'dzien' ? selectedDayLabel : weekRangeLabel}
                </p>
                <p className="text-muted-foreground truncate text-xs">
                    {view === 'dzien'
                        ? `Tydzień: ${weekRangeLabel}`
                        : `Wybrany dzień: ${selectedDayLabel}`}
                </p>
            </div>

            {/* Previous / today / next stay adjacent: they are one control in
                the user's head, and separating them by the width of the screen
                (as the banner did) made "Dzisiaj" look like a different tool. */}
            <div className="flex items-center gap-2">
                <ScheduleCalendarViewSwitch
                    view={view}
                    onSelectView={onSelectView}
                />

                <Button
                    type="button"
                    variant="outline"
                    size="circle"
                    onClick={() => moveSelectedDate(-stepDays)}
                    aria-label={`Poprzedni ${navigationUnitLabel}`}
                >
                    <ChevronLeft className="size-4" aria-hidden="true" />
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

                <Button
                    type="button"
                    variant="outline"
                    size="circle"
                    onClick={() => moveSelectedDate(stepDays)}
                    aria-label={`Następny ${navigationUnitLabel}`}
                >
                    <ChevronRight className="size-4" aria-hidden="true" />
                </Button>

                <Popover open={open} onOpenChange={setOpen}>
                    <PopoverTrigger asChild>
                        <Button
                            type="button"
                            variant="outline"
                            size="circle"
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
                        className="w-auto overflow-hidden rounded-md p-0 shadow-lg"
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
    );
};
