import { View, type TextStyle } from 'react-native';
import { router } from 'expo-router';

import { CalendarClock, ClipboardList } from 'lucide-react-native';

import { Group, HoursColumn, Label, NavRow, Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import { dayHeading } from '@/lib/date';
import { plural } from '@/lib/plural';
import { schoolRoutes } from '@/lib/routes';

import { type CalendarEvent } from './calendarApi';

// The backend filters the range by overlap alone, so a cancelled, expired or
// no-show lesson arrives here too. An unknown status stays out of the counters;
// a confirmed lesson past its time, awaiting its entry, is still a drive.
const COUNTED_LESSON_STATUSES = new Set([
    'proposed',
    'scheduled',
    'awaiting_school_confirmation',
    'completed',
]);

// Times and counters are scanned down a column, so the digits must not shift.
const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

// The count is drives, not rows, because a day also holds availability blocks
// and cancellations. A day with no drive says nothing rather than "0 jazd".
export function DayHeading({
    iso,
    events,
    todayISO,
    tomorrowISO,
}: {
    iso: string;
    events: readonly CalendarEvent[];
    todayISO: string;
    tomorrowISO: string;
}) {
    const drives = events.filter(isDrive).length;

    return (
        <View className="flex-row items-baseline justify-between gap-3 border-b border-border bg-background px-5 pb-2 pt-6">
            <Label className="shrink">
                {dayHeading(iso, todayISO, tomorrowISO)}
            </Label>
            {drives > 0 && (
                <Label style={TABULAR}>
                    {`${drives} ${plural(drives, 'jazda', 'jazdy', 'jazd')}`}
                </Label>
            )}
        </View>
    );
}

// Three lines, each clamped to one so the times stay a column. The full text
// still reaches a screen reader through `spoken` below.
export function AgendaRow({
    event,
    marker,
}: {
    event: CalendarEvent;
    /** The one word this row is marked with, or '' for every other row. */
    marker: string;
}) {
    // Only a lesson has a detail screen; slots and availability are background.
    const lessonUuid =
        event.type === 'lesson' && event.uuid ? event.uuid : null;

    // The whole row said once, marker word included: a blue bar alone does not
    // exist for a screen reader.
    const spoken = [
        lessonUuid
            ? `Jazda ${event.startTime}, ${event.title}`
            : `${event.title}, ${event.startTime}`,
        `do ${event.endTime}`,
        marker,
        event.statusLabel,
        event.subtitle,
    ]
        .filter(Boolean)
        .join('. ');

    return (
        <NavRow
            accessibilityLabel={spoken}
            stripe={marker !== '' ? 'primary' : undefined}
            leading={
                <HoursColumn start={event.startTime} end={event.endTime} />
            }
            trailing={
                marker !== '' ? (
                    <Label className="text-link">{marker}</Label>
                ) : undefined
            }
            onPress={
                lessonUuid === null
                    ? undefined
                    : () =>
                          router.push(
                              schoolRoutes.lesson.format({ uuid: lessonUuid }),
                          )
            }
        >
            <Text weight="bold" numberOfLines={1} className="text-dense">
                {event.title}
            </Text>

            {event.statusLabel !== '' && (
                <Text
                    numberOfLines={1}
                    className={cn('text-dense', statusColour(event))}
                >
                    {event.statusLabel}
                </Text>
            )}

            {event.subtitle !== '' && (
                <Text
                    numberOfLines={1}
                    className="text-caption text-muted-foreground"
                >
                    {event.subtitle}
                </Text>
            )}
        </NavRow>
    );
}

export function RelatedLinks() {
    return (
        <Group title="Powiązane">
            {/* The agenda answers "what is my Thursday", the list answers "what
                still needs me", so the queue keeps its own screen. */}
            <NavRow
                icon={ClipboardList}
                label="Lista jazd i rozliczenia"
                description="Jazdy do zamknięcia i rozliczenia"
                onPress={() => router.push(schoolRoutes.lessons.format())}
            />
            {/* The standing plan is set in the panel; a single moved Tuesday is
                entered here. */}
            <NavRow
                icon={CalendarClock}
                label="Moja dostępność"
                description="Wyjątki od stałego grafiku"
                onPress={() => router.push(schoolRoutes.availability.format())}
                last
            />
        </Group>
    );
}

export function isDrive(event: CalendarEvent): boolean {
    return event.type === 'lesson' && COUNTED_LESSON_STATUSES.has(event.status);
}

// The backend sends `destructive` both for booked-off time and for a no-show, so
// the tone alone cannot tell them apart and the row asks for the event type. Every
// other tone stays muted: colouring the rule leaves nothing for the exception.
function statusColour(event: CalendarEvent): string {
    if (event.tone === 'destructive') {
        return event.type === 'lesson'
            ? 'text-destructive'
            : 'text-muted-foreground';
    }
    if (event.tone === 'warning') return 'text-warning';
    if (event.tone === 'success') return 'text-success';
    return 'text-muted-foreground';
}
