import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

import {
    getScheduleCalendarEventCollisionDescription,
    getScheduleCalendarEventCollisionLabel,
    type ScheduleCalendarEventCollisionLayout,
} from '../layout';
import {
    getScheduleCalendarEventAccentClassName,
    getScheduleCalendarEventClassName,
    getScheduleCalendarEventCollisionIndicatorClassName,
    getScheduleCalendarEventCollisionStyle,
    getScheduleCalendarEventPlacementClassName,
} from '../styles';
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

const getScheduleCalendarEventCardTitle = (
    event: ScheduleCalendarEvent,
): string => {
    const kindLabelPart = event.kindLabel ? `${event.kindLabel} · ` : '';

    return `${event.startTime}-${event.endTime} · ${kindLabelPart}${event.title}`;
};

interface ScheduleCalendarEventCardProps<
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
> {
    event: TEvent;
    mode: ScheduleCalendarEventMode;
    details?: readonly ScheduleCalendarEventDetail[];
    actions?: ReactNode;
    collisionLayout?: ScheduleCalendarEventCollisionLayout<TEvent>;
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
    collisionLayout,
}: ScheduleCalendarEventCardProps<TEvent>) => {
    const collisionStyle = collisionLayout
        ? getScheduleCalendarEventCollisionStyle(collisionLayout)
        : undefined;
    const style =
        mode === 'absolute'
            ? {
                  top: `${getScheduleCalendarEventTop(event)}%`,
                  height: `${getScheduleCalendarEventHeight(event)}%`,
                  ...collisionStyle,
              }
            : undefined;
    const collisionLabel = collisionLayout
        ? getScheduleCalendarEventCollisionLabel(collisionLayout)
        : undefined;
    const collisionDescription = collisionLayout
        ? getScheduleCalendarEventCollisionDescription(collisionLayout)
        : undefined;
    const isBackground =
        event.visualRole === 'background' ||
        event.visualRole === 'background-overlay';

    return (
        <ScheduleCalendarEventDisclosure
            event={getScheduleCalendarEventSummary(event)}
            mode={mode}
            details={details}
            className={cn(
                'overflow-hidden rounded-md border p-2 shadow-xs backdrop-blur-sm transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:shadow-md',
                getScheduleCalendarEventClassName(event),
                !isBackground &&
                    cn(
                        'relative pl-3 before:absolute before:inset-y-2 before:left-1.5 before:w-1 before:rounded-sm',
                        getScheduleCalendarEventAccentClassName(event),
                    ),
                mode === 'absolute'
                    ? cn(
                          'absolute min-h-10',
                          getScheduleCalendarEventPlacementClassName(event),
                          collisionLayout?.isColliding && 'shadow-md',
                          collisionLayout?.isCrowded && 'pt-5 shadow-lg',
                      )
                    : 'block min-h-0 w-full',
            )}
            style={style}
            title={getScheduleCalendarEventCardTitle(event)}
            hideInlineContent={mode === 'absolute' && isBackground}
            inlineIndicator={collisionLabel}
            inlineIndicatorClassName={getScheduleCalendarEventCollisionIndicatorClassName(
                event,
            )}
            ariaDescription={collisionDescription}
        >
            {actions}
        </ScheduleCalendarEventDisclosure>
    );
};
