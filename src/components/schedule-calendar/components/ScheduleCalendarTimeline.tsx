'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';

import { cn } from '@/lib/cn';

import { scheduleCalendarHours } from '../constants';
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
}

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
}: ScheduleCalendarTimelineProps) => {
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const keyboardInstructionsId = useId();

    useEffect(() => {
        const scrollContainer = scrollContainerRef.current;
        if (!scrollContainer) return;

        scrollContainer.scrollTop = getScheduleCalendarInitialScrollTop();
    }, []);

    return (
        <div
            ref={scrollContainerRef}
            role="region"
            aria-label={ariaLabel}
            aria-describedby={keyboardInstructionsId}
            data-schedule-calendar-keyboard-scope="true"
            className="overflow-auto bg-card"
            style={{
                maxHeight: `${getScheduleCalendarTimelineViewportHeight()}px`,
            }}
        >
            <p id={keyboardInstructionsId} className="sr-only">
                Po przejściu fokusem na wpis albo wolny slot użyj strzałek,
                aby przechodzić po kalendarzu. Home i End przenoszą do
                pierwszego lub ostatniego elementu w danym dniu. Enter albo
                spacja otwiera zaznaczony element.
            </p>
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
                        style={{ height: `${getScheduleCalendarBodyHeight()}px` }}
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
    );
};
