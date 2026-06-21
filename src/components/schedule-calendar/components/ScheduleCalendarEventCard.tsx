import type { ReactNode } from 'react';

import { Badge } from '@/components/ui/badge';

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
import { getDefaultScheduleCalendarEventDetails } from '../utils';

const getBadgeVariant = (event: ScheduleCalendarEvent) => {
    switch (event.tone) {
        case 'primary':
            return 'pending';
        case 'success':
            return 'success';
        case 'warning':
            return 'warning';
        case 'destructive':
            return 'destructive';
        case 'secondary':
            return 'secondary';
        case 'info':
        case 'muted':
            return 'default';
    }
};

interface ScheduleCalendarEventCardProps<
    TEvent extends ScheduleCalendarEvent = ScheduleCalendarEvent,
> {
    event: TEvent;
    mode: ScheduleCalendarEventMode;
    details?: readonly ScheduleCalendarEventDetail[];
    actions?: ReactNode;
}

/**
 * Renders a single calendar event in either timeline or list mode.
 *
 * The component deliberately keeps the event body generic. Domain pages can pass
 * details and actions, but the visual structure remains shared across all
 * Drively calendars. That makes future calendars visually consistent while still
 * allowing feature-specific actions such as hiding an instructor slot.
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

    return (
        <article
            className={cn(
                'overflow-hidden rounded-xl border p-2 shadow-xs',
                getScheduleCalendarEventClassName(event),
                mode === 'absolute'
                    ? 'absolute right-1 left-1 min-h-12'
                    : 'min-h-0',
            )}
            style={style}
            title={`${event.startTime}-${event.endTime} · ${event.title}`}
        >
            <div className="flex min-w-0 items-start justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-bold">
                        {event.startTime}-{event.endTime}
                    </p>
                    <h3 className="truncate text-sm font-bold">
                        {event.title}
                    </h3>
                    {event.subtitle ? (
                        <p className="line-clamp-2 text-xs opacity-90">
                            {event.subtitle}
                        </p>
                    ) : null}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                    {event.statusLabel ? (
                        <Badge
                            variant={getBadgeVariant(event)}
                            className="hidden max-w-32 bg-white/80 text-current sm:flex"
                            showIcon={false}
                        >
                            <span className="truncate">
                                {event.statusLabel}
                            </span>
                        </Badge>
                    ) : null}
                    {actions}
                </div>
            </div>
            {details.length > 0 ? (
                <dl className="mt-1 grid gap-0.5 text-xs opacity-90">
                    {details.map((detail) => (
                        <div
                            key={`${detail.label}-${detail.value}`}
                            className={cn('flex gap-1', detail.className)}
                        >
                            <dt className="sr-only">{detail.label}</dt>
                            <dd className="truncate">{detail.value}</dd>
                        </div>
                    ))}
                </dl>
            ) : null}
        </article>
    );
};
