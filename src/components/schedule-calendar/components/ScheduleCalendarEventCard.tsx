import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

import { getScheduleCalendarEventClassName } from '../styles';
import {
    getScheduleCalendarEventHeight,
    getScheduleCalendarEventTop,
} from '../time';
import type {
    ScheduleCalendarEvent,
    ScheduleCalendarEventDetail,
    ScheduleCalendarEventMode,
} from '../types';
import {
    getDefaultScheduleCalendarEventDetails,
    getScheduleCalendarEventSummary,
} from '../utils';
import { ScheduleCalendarEventDisclosure } from './ScheduleCalendarEventDisclosure';

interface ScheduleCalendarEventCardProps<
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
> {
    event: TEvent;
    mode: ScheduleCalendarEventMode;
    details?: readonly ScheduleCalendarEventDetail[];
    actions?: ReactNode;
}

/**
 * Renders a compact clickable calendar event.
 *
 * The visible timeline rectangle only shows the time and title so it remains
 * readable in narrow columns. All secondary metadata is moved into the details
 * drawer rendered by `ScheduleCalendarEventDisclosure`.
 */
export const ScheduleCalendarEventCard = <
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
>({
    event,
    mode,
    details = getDefaultScheduleCalendarEventDetails(event),
    actions,
}: ScheduleCalendarEventCardProps<TEvent>) => {
    const style =
        mode === 'absolute'
            ? {
                  top: `${getScheduleCalendarEventTop(event)}%`,
                  height: `${getScheduleCalendarEventHeight(event)}%`,
              }
            : undefined;
    const isAvailabilityBackground =
        event.type === 'school_availability' ||
        event.type === 'instructor_availability';

    return (
        <ScheduleCalendarEventDisclosure
            event={getScheduleCalendarEventSummary(event)}
            mode={mode}
            details={details}
            className={cn(
                'overflow-hidden rounded-xl border p-2 shadow-xs',
                getScheduleCalendarEventClassName(event),
                mode === 'absolute'
                    ? cn(
                          'absolute right-1 left-1 min-h-10 hover:shadow-md',
                          isAvailabilityBackground ? 'z-10' : 'z-20',
                      )
                    : 'block w-full min-h-0 hover:shadow-md',
            )}
            style={style}
            title={`${event.startTime}-${event.endTime} · ${event.title}`}
            hideInlineContent={mode === 'absolute' && isAvailabilityBackground}
        >
            {actions}
        </ScheduleCalendarEventDisclosure>
    );
};
