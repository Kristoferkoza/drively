import { router } from 'expo-router';

import { HoursColumn, NavRow, Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import { courseRoutes } from '@/lib/routes';

import { type CalendarEvent } from './api';
import { getEventCourseUuid } from './events';

// Three lines, each capped at one, so the times stay aligned down the whole
// fortnight and the rows keep one height. The full text still reaches a screen
// reader through `spoken` below.
export function AgendaRow({
    event,
    showSchool,
}: {
    event: CalendarEvent;
    /** Only when the timeline actually spans more than one school. */
    showSchool: boolean;
}) {
    const courseUuid = getEventCourseUuid(event);
    const awaiting = isAwaitingAnswer(event);
    const meta = metaLine(event);
    const school = showSchool ? (event.schoolName ?? '') : '';

    // The school is spoken even when the rows do not print it: a screen reader
    // hears one entry at a time and cannot see that the list is all one school.
    const spoken = [
        `${event.title}, ${event.startTime}`,
        `do ${event.endTime}`,
        event.statusLabel,
        meta,
        event.schoolName ?? '',
    ]
        .filter(Boolean)
        .join('. ');

    return (
        <NavRow
            accessibilityLabel={spoken}
            // The one exception this list marks, and never the only signal: the
            // status underneath says the same thing in Polish (DESIGN.md §5).
            stripe={awaiting ? 'warning' : undefined}
            leading={
                <HoursColumn start={event.startTime} end={event.endTime} />
            }
            // A row with no course is not a door. Making it look tappable would
            // promise a screen that does not exist for a free slot.
            onPress={
                courseUuid === null
                    ? undefined
                    : () =>
                          router.push(
                              courseRoutes.detail.format({ uuid: courseUuid }),
                          )
            }
        >
            <Text weight="bold" numberOfLines={1} className="text-dense">
                {event.title}
            </Text>

            {event.statusLabel !== '' && (
                <Text
                    weight={awaiting ? 'bold' : 'regular'}
                    numberOfLines={1}
                    className={cn('text-dense', statusColour(event.tone))}
                >
                    {event.statusLabel}
                </Text>
            )}

            {meta !== '' && (
                <Text
                    numberOfLines={1}
                    className="text-caption text-muted-foreground"
                >
                    {meta}
                </Text>
            )}

            {/* The school keeps a line of its own: the timeline spans every school,
                and on the meta line it was the first thing the ellipsis ate. */}
            {school !== '' && (
                <Text
                    numberOfLines={1}
                    className="text-caption text-muted-foreground"
                >
                    {school}
                </Text>
            )}
        </NavRow>
    );
}

// The course check is what makes the answer *this* person's: the same timeline
// carries lessons they teach, whose proposals are waiting for somebody else.
export function isAwaitingAnswer(event: CalendarEvent): boolean {
    return event.status === 'proposed' && getEventCourseUuid(event) !== null;
}

// The tone comes from the backend, the only place that knows what an entry
// means. `destructive` is not mapped to red here: on this screen it marks
// unavailability rather than failure, and a planned holiday is not an alarm.
function statusColour(tone: string): string {
    if (tone === 'warning') return 'text-warning';
    if (tone === 'success') return 'text-success';
    return 'text-muted-foreground';
}

// A lesson's subtitle already names the instructor, while a theory class puts
// its topic there, so the dedupe below decides whether to add the teacher.
function metaLine(event: CalendarEvent): string {
    const parts: string[] = [];
    // The school is not here: it gets its own line in the row.
    for (const part of [event.subtitle, event.instructorName]) {
        if (part && !parts.some((seen) => seen.includes(part))) {
            parts.push(part);
        }
    }
    return parts.join(' · ');
}
