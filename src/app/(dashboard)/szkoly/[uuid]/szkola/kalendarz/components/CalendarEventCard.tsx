import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';

import type { SchoolCalendarEvent } from '../../../lib/calendar-schemas';
import { getCalendarEventClassName } from '../lib/calendar-event-styles';
import {
    getCalendarEventHeight,
    getCalendarEventTop,
} from '../lib/calendar-layout';
import { HideBookableSlotButton } from './HideBookableSlotButton';

const getBadgeVariant = (event: SchoolCalendarEvent) => {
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

interface CalendarEventCardProps {
    event: SchoolCalendarEvent;
    mode: 'absolute' | 'list';
    schoolUuid?: string;
    canManageBookableSlots?: boolean;
}

export const CalendarEventCard = ({
    event,
    mode,
    schoolUuid,
    canManageBookableSlots = false,
}: CalendarEventCardProps) => {
    const style =
        mode === 'absolute'
            ? {
                  top: `${getCalendarEventTop(event)}%`,
                  height: `${getCalendarEventHeight(event)}%`,
              }
            : undefined;

    return (
        <article
            className={cn(
                'overflow-hidden rounded-xl border p-2 shadow-xs',
                getCalendarEventClassName(event),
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
                            <span className="truncate">{event.statusLabel}</span>
                        </Badge>
                    ) : null}
                    {schoolUuid &&
                    canManageBookableSlots &&
                    event.type === 'bookable_slot' &&
                    event.status === 'active' ? (
                        <HideBookableSlotButton
                            schoolUuid={schoolUuid}
                            slotUuid={event.uuid}
                            compact={mode === 'absolute'}
                        />
                    ) : null}
                </div>
            </div>
            <dl className="mt-1 grid gap-0.5 text-xs opacity-90">
                {event.instructorName ? (
                    <div className="flex gap-1">
                        <dt className="sr-only">Instruktor</dt>
                        <dd className="truncate">{event.instructorName}</dd>
                    </div>
                ) : null}
                {event.note ? (
                    <div className="hidden gap-1 md:flex">
                        <dt className="sr-only">Notatka</dt>
                        <dd className="truncate">{event.note}</dd>
                    </div>
                ) : null}
            </dl>
        </article>
    );
};
