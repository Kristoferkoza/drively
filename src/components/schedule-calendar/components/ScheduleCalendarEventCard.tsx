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
 * Foreground events show time and title in the timeline. Background events keep
 * the same clickable surface for accessibility and details, but hide inline text
 * in absolute timeline mode so availability ranges do not compete with concrete
 * lessons, slots or unavailable blocks rendered above them.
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
    const isBackground =
        event.visualRole === 'background' ||
        event.visualRole === 'background-overlay';
    const isBackgroundOverlay = event.visualRole === 'background-overlay';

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
                          'absolute min-h-10 hover:shadow-md',
                          isBackgroundOverlay
                              ? 'right-3 left-3 z-[15] border-dashed'
                              : 'right-1 left-1',
                          isBackground && !isBackgroundOverlay ? 'z-10' : '',
                          !isBackground ? 'z-20' : '',
                      )
                    : 'block min-h-0 w-full hover:shadow-md',
            )}
            style={style}
            title={`${event.startTime}-${event.endTime} · ${event.title}`}
            hideInlineContent={mode === 'absolute' && isBackground}
        >
            {actions}
        </ScheduleCalendarEventDisclosure>
    );
};
