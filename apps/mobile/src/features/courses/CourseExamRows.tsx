import { Pressable, View, type TextStyle } from 'react-native';

import { Button, Card, Heading, Label, Text } from '@/components/ui';
import { WORD_EXAM } from '@/features/theory/examBlueprint';
import { cn } from '@/lib/cn';
import {
    formatDateTime,
    formatDayHeader,
    toWarsawClockTime,
    toWarsawISODate,
} from '@/lib/date';

import { type CourseExam } from './api';
import { EXAM_STATUS } from './status';

// Dates, hours and counters are scanned down a column rather than read
// (DESIGN.md section 5 point 4).
const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

const DAY_MS = 86_400_000;

// The only marked card. The date stays under the countdown, because a relative
// count cannot be written on a calendar. A date already behind keeps its SCHEDULED
// status, so the headline falls back to the date.
export function NextExamCard({
    exam,
    onEdit,
}: {
    exam: CourseExam;
    /** Absent when this exam is not the learner's to move. */
    onEdit?: () => void;
}) {
    const slot = warsawSlot(exam.scheduledAt);
    const days = slot ? daysUntil(slot.day) : null;
    const when = slot
        ? `${formatDayHeader(slot.day)}, ${slot.time}`
        : 'Termin nieustalony';
    // The learner writes this in the form below, so dropping it would leave the
    // note readable only by reopening the form that wrote it.
    const note = exam.resultNote.trim();

    let eyebrow = 'Najbliższy egzamin';
    let headline = when;
    let showDate = false;
    if (days !== null && days >= 0) {
        headline = countdown(days);
        showDate = true;
    } else if (days !== null) {
        eyebrow = 'Termin minął';
    }

    return (
        <Card
            weight="hero"
            marker
            testID="next-exam"
            className="mx-5 mt-5 gap-3"
        >
            {/* One screen-reader target instead of five fragments; the button stays focusable outside
                it. The label replaces the children, so every line inside is named here, the note included. */}
            <View
                accessible
                accessibilityLabel={[
                    eyebrow,
                    headline,
                    showDate ? when : '',
                    exam.label,
                    note,
                ]
                    .filter(Boolean)
                    .join('. ')}
                className="gap-1"
            >
                <Label>{eyebrow}</Label>
                <Heading className="text-title">{headline}</Heading>
                {showDate && (
                    <Text weight="bold" className="text-dense" style={TABULAR}>
                        {when}
                    </Text>
                )}
                {/* The backend names the kind and the type in one sentence
                    ("Egzamin WORD teoretyczny"), so the client does not spell
                    the same two facts out a second time underneath it. */}
                <Text className="text-dense text-muted-foreground">
                    {exam.label}
                </Text>
                {note !== '' && (
                    <Text className="text-caption text-muted-foreground">
                        {note}
                    </Text>
                )}
            </View>

            {onEdit && (
                <Button variant="outline" size="sm" onPress={onEdit}>
                    Zmień termin
                </Button>
            )}
        </Card>
    );
}

// Every row here shares one status, so what differs is the day, the hour and
// the note naming the exam centre. The whole row is the target, and it takes
// the selected surface on tap, because the form can open several rows below.
export function ScheduledExamRow({
    exam,
    selected,
    last,
    onEdit,
}: {
    exam: CourseExam;
    /** This row's exam is the one currently open in the form. */
    selected: boolean;
    /** The last row leaves its bottom hairline to the group. */
    last: boolean;
    /** Absent when this exam is not the learner's to move. */
    onEdit?: () => void;
}) {
    const slot = warsawSlot(exam.scheduledAt);
    const day = slot ? formatDayHeader(slot.day) : 'Termin nieustalony';
    const note = exam.resultNote.trim();

    const label = [day, slot?.time ?? '', exam.label, note]
        .filter(Boolean)
        .join('. ');

    const surface = cn(
        'min-h-[56px] px-5 py-3',
        selected ? 'bg-muted' : 'bg-card',
        !last && 'border-b border-border',
    );

    const body = (
        <View className="gap-1">
            <View className="flex-row items-baseline justify-between gap-3">
                <Text
                    weight="bold"
                    className="shrink text-dense"
                    style={TABULAR}
                >
                    {day}
                </Text>
                {slot && (
                    <Text weight="bold" className="text-dense" style={TABULAR}>
                        {slot.time}
                    </Text>
                )}
            </View>
            <Text className="text-dense text-muted-foreground">
                {exam.label}
            </Text>
            {note !== '' && (
                <Text className="text-caption text-muted-foreground">
                    {note}
                </Text>
            )}
        </View>
    );

    if (!onEdit) {
        return (
            <View accessible accessibilityLabel={label} className={surface}>
                {body}
            </View>
        );
    }

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityHint="Otwiera formularz zmiany terminu"
            accessibilityState={{ selected }}
            onPress={onEdit}
            className={cn(surface, 'active:bg-muted')}
        >
            {body}
        </Pressable>
    );
}

// A theory score exists nowhere else in the app, so it rides on the row.
// `practicePassed` does not: it repeats the status word beside it.
export function FinishedExamRow({
    exam,
    last,
}: {
    exam: CourseExam;
    last: boolean;
}) {
    const when = exam.scheduledAt
        ? formatDateTime(exam.scheduledAt)
        : 'Termin nieustalony';
    const note = exam.resultNote.trim();
    const outcome = [
        EXAM_STATUS[exam.status],
        exam.examType === 'THEORY' && exam.theoryPoints !== null
            ? `Wynik: ${exam.theoryPoints}/${WORD_EXAM.maxScore}`
            : '',
    ]
        .filter(Boolean)
        .join(' · ');

    return (
        <View
            accessible
            accessibilityLabel={[exam.label, when, outcome, note]
                .filter(Boolean)
                .join('. ')}
            className={cn(
                // Behind the reader, so it recedes into the page instead of
                // sitting on the card surface the booked dates use.
                'min-h-[56px] gap-1 bg-background px-5 py-3',
                !last && 'border-b border-border',
            )}
        >
            <View className="flex-row items-baseline justify-between gap-3">
                <Text weight="bold" className="shrink text-dense">
                    {exam.label}
                </Text>
                <Text
                    className="shrink text-right text-dense text-muted-foreground"
                    style={TABULAR}
                >
                    {when}
                </Text>
            </View>
            <Text
                className={cn(
                    'text-dense',
                    exam.status === 'FAILED' && 'text-destructive',
                )}
            >
                {outcome}
            </Text>
            {note !== '' && (
                <Text className="text-caption text-muted-foreground">
                    {note}
                </Text>
            )}
        </View>
    );
}

// A WORD slot is a Warsaw wall-clock time read off a printout, so a phone set
// to London must not show a different hour.
function warsawSlot(iso: string | null): { day: string; time: string } | null {
    if (!iso) return null;
    const at = new Date(iso);
    if (Number.isNaN(at.getTime())) return null;
    return { day: toWarsawISODate(at), time: toWarsawClockTime(at) };
}

// Both sides anchored at midnight UTC, so this counts calendar days rather than
// 24-hour blocks and does not slip when the clocks change in between.
function daysUntil(day: string): number {
    const target = Date.parse(`${day}T00:00:00Z`);
    const today = Date.parse(`${toWarsawISODate(new Date())}T00:00:00Z`);
    return Math.round((target - today) / DAY_MS);
}

function countdown(days: number): string {
    if (days === 0) return 'Egzamin dzisiaj';
    if (days === 1) return 'Egzamin jutro';
    // Polish takes "dni" after "za" for every count above one, 22 and 25
    // included, so this needs no plural rule.
    return `Egzamin za ${days} dni`;
}
