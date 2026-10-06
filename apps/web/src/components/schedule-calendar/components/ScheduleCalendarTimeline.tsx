'use client';

import {
    useEffect,
    useId,
    useRef,
    useState,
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
    getScheduleCalendarResponsiveTimelineHeight,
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
    /** Whether the view has an add action; without one Alt+N is neither shown nor handled. */
    canCreate: boolean;
}

const scheduleCalendarShortcutStartMinutes =
    SCHEDULE_CALENDAR_DEFAULT_VISIBLE_START_HOUR * 60;

/** Mobile passes one day column with no large minimum width; desktop passes seven and scrolls. */
export const ScheduleCalendarTimeline = ({
    children,
    columnsClassName,
    minWidthClassName = 'min-w-[960px]',
    hourRailClassName,
    ariaLabel = 'Oś czasu kalendarza',
    shortcutDate,
    filterA11ySummary,
    canCreate,
}: ScheduleCalendarTimelineProps) => {
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const keyboardInstructionsId = useId();
    const filterSummaryId = useId();
    const describedBy = filterA11ySummary
        ? `${keyboardInstructionsId} ${filterSummaryId}`
        : keyboardInstructionsId;
    // A safe, server-renderable default until the effect below measures the
    // real viewport (a fixed 929px scrolled the page and the
    // grid at once on short windows, and left dead space on tall ones).
    const [maxHeight, setMaxHeight] = useState(
        getScheduleCalendarTimelineViewportHeight(),
    );

    useEffect(() => {
        const scrollContainer = scrollContainerRef.current;
        if (!scrollContainer) return;

        scrollContainer.scrollTop = getScheduleCalendarInitialScrollTop();
    }, []);

    useEffect(() => {
        const scrollContainer = scrollContainerRef.current;
        if (!scrollContainer) return;

        // The top offset comes from document flow above the grid, not from
        // the grid's own (dynamic) height, so measuring it on every resize
        // cannot feed back into itself.
        const updateMaxHeight = () => {
            const { top } = scrollContainer.getBoundingClientRect();
            setMaxHeight(
                getScheduleCalendarResponsiveTimelineHeight(
                    top,
                    window.innerHeight,
                ),
            );
        };

        updateMaxHeight();
        window.addEventListener('resize', updateMaxHeight);
        return () => window.removeEventListener('resize', updateMaxHeight);
    }, []);

    const handleTimelineKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (handleScheduleCalendarCreateShortcut(event)) return;

        handleScheduleCalendarKeyboardNavigation(event);
    };

    return (
        <div
            className="group/schedule-calendar-timeline space-y-2"
            data-schedule-calendar-keyboard-scope="true"
            data-schedule-calendar-can-create={canCreate}
            data-schedule-calendar-shortcut-date={shortcutDate}
            data-schedule-calendar-shortcut-start-minutes={
                scheduleCalendarShortcutStartMinutes
            }
        >
            {/* Keyboard focus only: a tap focuses the entry too, and the frame appearing above it moved the entry before the tap landed. */}
            <div className="text-foreground hidden rounded-md border border-blue-600/15 bg-blue-600/10 px-3 py-2 text-xs group-has-[:focus-visible]/schedule-calendar-timeline:flex group-has-[:focus-visible]/schedule-calendar-timeline:flex-wrap group-has-[:focus-visible]/schedule-calendar-timeline:items-center group-has-[:focus-visible]/schedule-calendar-timeline:gap-2">
                <span className="font-bold">Skróty kalendarza:</span>
                {canCreate && (
                    <span className="inline-flex items-center gap-1">
                        <Kbd>Alt</Kbd>
                        <span aria-hidden="true">+</span>
                        <Kbd>N</Kbd>
                        <span>dodaje wpis w najbliższym wolnym terminie.</span>
                    </span>
                )}
                <span className="text-muted-foreground">
                    Strzałki poruszają po wpisach, Home i End po dniu.
                </span>
            </div>
            {/* eslint-disable-next-line jsx-a11y-x/no-noninteractive-element-interactions -- the region is a focusable scroll container whose shortcuts (aria-keyshortcuts, the sr-only text) also catch keys bubbling up from the entries inside it. */}
            <div
                ref={scrollContainerRef}
                // The timeline is not an ARIA tabular grid (grid requires a
                // row/gridcell structure - axe: aria-required-children,
                // critical). The region keeps its name, shortcuts and focus.
                role="region"
                aria-label={ariaLabel}
                aria-describedby={describedBy}
                aria-keyshortcuts={
                    canCreate
                        ? scheduleCalendarCreateShortcutAriaKey
                        : undefined
                }
                tabIndex={0}
                onKeyDown={handleTimelineKeyDown}
                data-schedule-calendar-keyboard-scope="true"
                data-schedule-calendar-can-create={canCreate}
                data-schedule-calendar-shortcut-date={shortcutDate}
                data-schedule-calendar-shortcut-start-minutes={
                    scheduleCalendarShortcutStartMinutes
                }
                className="focus-visible:focus-ring bg-card overflow-auto"
                style={{ maxHeight: `${maxHeight}px` }}
            >
                <p id={keyboardInstructionsId} className="sr-only">
                    {canCreate &&
                        'Po przejściu fokusem na kalendarz użyj Alt+N, aby dodać wpis w najbliższym wolnym terminie. '}
                    Strzałki przechodzą po istniejących wpisach, Home i End
                    przenoszą do pierwszego lub ostatniego wpisu w danym dniu.
                    Enter albo spacja otwiera zaznaczony wpis.
                </p>
                {filterA11ySummary && (
                    <p id={filterSummaryId} className="sr-only">
                        {filterA11ySummary}
                    </p>
                )}
                <div className={cn(minWidthClassName, columnsClassName)}>
                    <div
                        className={cn(
                            'bg-card/95 border-border border-r',
                            hourRailClassName,
                        )}
                        aria-hidden="true"
                    >
                        <div className="bg-muted border-border sticky top-0 z-30 h-16.25 border-b" />
                        <div
                            style={{
                                height: `${getScheduleCalendarBodyHeight()}px`,
                            }}
                        >
                            {scheduleCalendarHours.slice(0, -1).map((hour) => (
                                <div
                                    key={hour}
                                    className="text-muted-foreground border-border/70 h-18 border-b pt-1.5 pr-2 text-right text-xs font-bold tabular-nums"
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
