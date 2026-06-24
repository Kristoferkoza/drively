'use client';

import {
    useEffect,
    useId,
    useRef,
    type KeyboardEvent,
    type ReactNode,
} from 'react';

import { Kbd } from '@/components/ui/kbd';

import { cn } from '@/lib/cn';

import {
    SCHEDULE_CALENDAR_DEFAULT_VISIBLE_START_HOUR,
    scheduleCalendarHours,
} from '../constants';
import {
    handleScheduleCalendarCreateShortcut,
    handleScheduleCalendarKeyboardNavigation,
    scheduleCalendarCreateShortcutAriaKey,
} from '../keyboard';
import {
    getScheduleCalendarBodyHeight,
    getScheduleCalendarInitialScrollTop,
    getScheduleCalendarTimelineViewportHeight,
} from '../time';

interface ScheduleCalendarTimelineProps {
    children: ReactNode;
    columnsClassName: string;
    minWidthClassName?: string;
    hourRailClassName?: string;
    ariaLabel?: string;
    shortcutDate?: string;
    filterA11ySummary?: string;
}

const scheduleCalendarShortcutStartMinutes =
    SCHEDULE_CALENDAR_DEFAULT_VISIBLE_START_HOUR * 60;

/**
 * Shared timeline scaffold for both mobile and desktop schedule views.
 *
 * The first column contains hour labels and each child is expected to render one
 * date column. Mobile pages pass a single day column with no large minimum
 * width, while desktop pages pass seven day columns and keep horizontal scroll.
 */
export const ScheduleCalendarTimeline = ({
    children,
    columnsClassName,
    minWidthClassName = 'min-w-[960px]',
    hourRailClassName,
    ariaLabel = 'Oś czasu kalendarza',
    shortcutDate,
    filterA11ySummary,
}: ScheduleCalendarTimelineProps) => {
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const keyboardInstructionsId = useId();
    const filterSummaryId = useId();
    const describedBy = filterA11ySummary
        ? `${keyboardInstructionsId} ${filterSummaryId}`
        : keyboardInstructionsId;

    useEffect(() => {
        const scrollContainer = scrollContainerRef.current;
        if (!scrollContainer) return;

        scrollContainer.scrollTop = getScheduleCalendarInitialScrollTop();
    }, []);

    const handleTimelineKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (handleScheduleCalendarCreateShortcut(event)) return;

        handleScheduleCalendarKeyboardNavigation(event);
    };

    return (
        <div
            className="group/schedule-calendar-timeline space-y-2"
            data-schedule-calendar-keyboard-scope="true"
            data-schedule-calendar-shortcut-date={shortcutDate}
            data-schedule-calendar-shortcut-start-minutes={
                scheduleCalendarShortcutStartMinutes
            }
        >
            <div className="hidden rounded-md border border-blue-600/15 bg-blue-100/45 px-3 py-2 text-xs text-blue-950 shadow-xs group-focus-within/schedule-calendar-timeline:flex group-focus-within/schedule-calendar-timeline:flex-wrap group-focus-within/schedule-calendar-timeline:items-center group-focus-within/schedule-calendar-timeline:gap-2">
                <span className="font-bold">Skróty kalendarza:</span>
                <span className="inline-flex items-center gap-1">
                    <Kbd>Alt</Kbd>
                    <span aria-hidden="true">+</span>
                    <Kbd>N</Kbd>
                    <span>dodaje wpis w najbliższym wolnym terminie.</span>
                </span>
                <span className="text-blue-950/75">
                    Strzałki poruszają po wpisach, Home i End po dniu.
                </span>
            </div>
            <div
                ref={scrollContainerRef}
                role="grid"
                aria-label={ariaLabel}
                aria-describedby={describedBy}
                aria-keyshortcuts={scheduleCalendarCreateShortcutAriaKey}
                tabIndex={0}
                onKeyDown={handleTimelineKeyDown}
                data-schedule-calendar-keyboard-scope="true"
                data-schedule-calendar-shortcut-date={shortcutDate}
                data-schedule-calendar-shortcut-start-minutes={
                    scheduleCalendarShortcutStartMinutes
                }
                className="focus-visible:ring-ring overflow-auto bg-card focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden"
                style={{
                    maxHeight: `${getScheduleCalendarTimelineViewportHeight()}px`,
                }}
            >
                <p id={keyboardInstructionsId} className="sr-only">
                    Po przejściu fokusem na kalendarz użyj Alt+N, aby dodać
                    wpis w najbliższym wolnym terminie. Strzałki przechodzą po
                    istniejących wpisach, Home i End przenoszą do pierwszego lub
                    ostatniego wpisu w danym dniu. Enter albo spacja otwiera
                    zaznaczony wpis.
                </p>
                {filterA11ySummary ? (
                    <p id={filterSummaryId} className="sr-only">
                        {filterA11ySummary}
                    </p>
                ) : null}
                <div className={cn(minWidthClassName, columnsClassName)}>
                    <div
                        className={cn(
                            'border-r border-gray-100 bg-card/95',
                            hourRailClassName,
                        )}
                        aria-hidden="true"
                    >
                        <div className="sticky top-0 z-30 h-[65px] border-b border-gray-100 bg-muted" />
                        <div
                            style={{
                                height: `${getScheduleCalendarBodyHeight()}px`,
                            }}
                        >
                            {scheduleCalendarHours.slice(0, -1).map((hour) => (
                                <div
                                    key={hour}
                                    className="h-[72px] border-b border-gray-100/80 pr-2 pt-1.5 text-right text-xs font-bold text-muted-foreground"
                                >
                                    {String(hour).padStart(2, '0')}:00
                                </div>
                            ))}
                        </div>
                    </div>
                    {children}
                </div>
            </div>
        </div>
    );
};
