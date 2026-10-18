'use client';

import { useEffect, useState } from 'react';

import { pl } from 'date-fns/locale';
import {
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    RotateCcw,
} from 'lucide-react';
import { parseAsString, useQueryState } from 'nuqs';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { labelDayButtonWithMark } from '@/components/ui/calendar-labels';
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
import type {
    ScheduleCalendarDayMarks,
    ScheduleCalendarViewParam,
} from '../types';
import { ScheduleCalendarViewSwitch } from './ScheduleCalendarViewSwitch';

interface ScheduleCalendarNavigationProps {
    selectedDate: string;
    selectedDayLabel: string;
    weekRangeLabel: string;
    dateParamName?: string;
    view: ScheduleCalendarViewParam;
    onSelectView: (view: ScheduleCalendarViewParam) => void;
    dayMarks?: ScheduleCalendarDayMarks;
}

const getNavigationUnitLabel = (stepDays: number) =>
    Math.abs(stepDays) === 1 ? 'dzień' : 'zakres';

// Calendar pages load events on the server, so this client component changes only
// the date query parameter and preserves every other filter.
const MOBILE_STEP_DAYS = 1;
const DESKTOP_STEP_DAYS = 7;

export const ScheduleCalendarNavigation = ({
    selectedDate,
    selectedDayLabel,
    weekRangeLabel,
    dateParamName = 'dzien',
    view,
    onSelectView,
    dayMarks,
}: ScheduleCalendarNavigationProps) => {
    const [, setDateParam] = useQueryState(
        dateParamName,
        parseAsString.withOptions({ shallow: false, history: 'push' }),
    );
    const [open, setOpen] = useState(false);
    const [isMobileTimeline, setIsMobileTimeline] = useState(false);
    const selectedDay = parseScheduleCalendarDate(selectedDate);
    const markedDays = new Set(dayMarks?.days);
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
        void setDateParam(formatScheduleCalendarDateParam(date));
        setOpen(false);
    };

    const moveSelectedDate = (days: number) => {
        updateSelectedDate(addScheduleCalendarDays(selectedDay, days));
    };

    return (
        // A toolbar, not a banner (mockup `docs/design/02-kalendarz.html`): the
        // date is context the user reads off the grid underneath, so it sits as
        // quiet text beside the controls instead of a heading over a tinted box.
        <div className="@container flex flex-wrap items-center gap-x-3 gap-y-2">
            {/* Below 42rem of the toolbar's own width the range takes its own line: the controls
                need about 400px, and the sidebar leaves a 768px tablet only 512px to share. */}
            {/* The day view headlines the day. The swap follows the URL param, not the media query:
                the viewport is unknown on the server, and a label rewriting itself on mount is worse. */}
            <div className="w-full min-w-0 @2xl:w-auto @2xl:flex-1">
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
                    icon={ChevronLeft}
                    onClick={() => moveSelectedDate(-stepDays)}
                    aria-label={`Poprzedni ${navigationUnitLabel}`}
                ></Button>

                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    icon={RotateCcw}
                    onClick={() => updateSelectedDate(new Date())}
                >
                    Dzisiaj
                </Button>

                <Button
                    type="button"
                    variant="outline"
                    size="circle"
                    icon={ChevronRight}
                    onClick={() => moveSelectedDate(stepDays)}
                    aria-label={`Następny ${navigationUnitLabel}`}
                ></Button>

                <Popover open={open} onOpenChange={setOpen}>
                    <PopoverTrigger asChild>
                        <Button
                            type="button"
                            variant="outline"
                            size="circle"
                            icon={CalendarDays}
                            aria-label="Wybierz dzień z kalendarza"
                        ></Button>
                    </PopoverTrigger>
                    <PopoverContent
                        align="end"
                        sideOffset={8}
                        className="w-auto overflow-hidden p-0"
                    >
                        <Calendar
                            mode="single"
                            selected={selectedDay}
                            defaultMonth={selectedDay}
                            onSelect={(date) => {
                                if (date) updateSelectedDate(date);
                            }}
                            locale={pl}
                            modifiers={{
                                marked: (date) =>
                                    markedDays.has(
                                        formatScheduleCalendarDateParam(date),
                                    ),
                            }}
                            labels={
                                dayMarks && {
                                    labelDayButton: labelDayButtonWithMark(
                                        dayMarks.label,
                                    ),
                                }
                            }
                            onMonthChange={dayMarks?.onMonthChange}
                        />
                    </PopoverContent>
                </Popover>
            </div>
        </div>
    );
};
