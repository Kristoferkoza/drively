import { useMemo, useState } from 'react';
import { Pressable, View, type TextStyle } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { GraduationCap } from 'lucide-react-native';

import {
    Button,
    Card,
    DateTimeField,
    EmptyState,
    Field,
    Group,
    Heading,
    Input,
    KeyboardAvoiding,
    Label,
    QueryState,
    Screen,
    ScreenHeader,
    SegmentedControl,
    Text,
} from '@/components/ui';
import {
    createStateExam,
    fetchCourseExams,
    fetchMyCourse,
    updateStateExam,
    type CourseExam,
    type CourseExamStatus,
} from '@/features/courses/api';
import {
    EMPTY_STATE_EXAM_DRAFT,
    fromScheduledAt,
    toStateExamPayload,
    validateStateExamDraft,
    type DraftError,
    type StateExamDraft,
} from '@/features/courses/stateExamDraft';
import { apiErrorMessage } from '@/lib/api/errorMessage';
import { cn } from '@/lib/cn';
import {
    formatDateTime,
    formatDayHeader,
    toWarsawClockTime,
    toWarsawISODate,
} from '@/lib/date';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// Dates, hours and counters are scanned down a column rather than read
// (DESIGN.md section 5 point 4).
const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

const DAY_MS = 86_400_000;

/**
 * The status word, identical to the one the web panel prints.
 *
 * Web owns the domain labels (`apps/web/src/lib/status/exams.ts`) and mobile
 * does not invent its own (DESIGN.md section 5). The card this screen absorbed
 * kept a second copy of this map and had drifted from it: it called a cancelled
 * exam "Anulowany" while every other surface in the product says "Odwołany".
 * One copy, in the one file that renders it, is how that stops recurring.
 */
const STATUS_LABEL: Record<CourseExamStatus, string> = {
    SCHEDULED: 'Zaplanowany',
    PASSED: 'Zdany',
    FAILED: 'Niezdany',
    CANCELLED: 'Odwołany',
};

const TYPE_OPTIONS = [
    { value: 'THEORY', label: 'Teoria' },
    { value: 'PRACTICAL', label: 'Praktyka' },
] as const;

/**
 * Only a scheduled state exam is the learner's to move. An internal exam is the
 * school's assessment, and a finished one has a result attached to the date it
 * happened on.
 */
const canEdit = (exam: CourseExam) =>
    exam.examKind === 'STATE' && exam.status === 'SCHEDULED';

/**
 * The learner's exams: what is still ahead, and what the record already says.
 *
 * The screen used to be a stack of identical cards under a ~400 dp form, so the
 * one date that actually matters, the next one, sat below the fold behind a
 * form nobody had asked for yet. It is ranked now: the nearest date is the
 * object of the screen and takes the only marker on it, the remaining booked
 * dates are rows, and everything closed recedes into the page.
 *
 * The ranking is the point. The endpoint answers in a flat `scheduledAt` order,
 * which puts a two-year-old internal exam above the WORD date next Thursday.
 *
 * Nothing here re-derives a status from a clock: `SCHEDULED` stays `SCHEDULED`
 * until the school records a result (DESIGN.md section 5). The only thing read
 * off the calendar is how many days away a date is, which is arithmetic on the
 * date rather than a verdict on the exam.
 */
export default function CourseExamsScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    // One form in two moods. "Przenieśli mnie na 20." is the same sentence as
    // "mam termin", so a separate edit form would be this one with new labels.
    const [editing, setEditing] = useState<CourseExam | null>(null);

    const {
        data: exams,
        isLoading,
        error,
        refetch,
    } = useQuery({
        queryKey: ['my-course', uuid, 'exams'],
        queryFn: () => fetchCourseExams(uuid),
        enabled: Boolean(uuid),
    });

    useAuthErrorSignOut(error);

    // The same key and fetcher the course screen already uses, so arriving from
    // there costs no request. The exams payload names neither the course nor its
    // licence category, and without a category the header has nothing true to
    // put on the plate.
    //
    // It enriches the header rather than gating the screen: if it fails, the
    // exams still render, exactly as `jazdy.tsx` treats the same query.
    const { data: course } = useQuery({
        queryKey: ['my-course', uuid],
        queryFn: () => fetchMyCourse(uuid),
        enabled: Boolean(uuid),
    });

    const { scheduled, finished, passedCount } = useMemo(() => {
        const all = exams ?? [];
        return {
            // Both halves run towards now, because that is where the reader is
            // standing: the nearest date first, then the most recent record.
            scheduled: all
                .filter((exam) => exam.status === 'SCHEDULED')
                .sort(byScheduledAt(1)),
            finished: all
                .filter((exam) => exam.status !== 'SCHEDULED')
                .sort(byScheduledAt(-1)),
            // The server's own PASSED, counted. Deliberately not "N z M": a
            // denominator built from rows that also hold failures and
            // cancellations would state a pass rate the server never sent.
            passedCount: all.filter((exam) => exam.status === 'PASSED').length,
        };
    }, [exams]);

    // The hero needs a date to count down to, and a date nobody has set yet
    // sorts last, so `scheduled[0]` either is the nearest exam or has no date at
    // all, in which case there is no nearest exam and every row goes to the
    // group below.
    const next = scheduled[0]?.scheduledAt ? scheduled[0] : undefined;
    const rest = next ? scheduled.slice(1) : scheduled;

    const editingUuid = editing?.uuid ?? null;
    // The form follows whatever opened it instead of sitting in one fixed slot.
    // It opens under the hero for a new date and for the hero's own button, and
    // under the group when the tapped row is in the group, so the answer to a
    // tap is never a screenful away from the tap. There is no scroll-to:
    // `Screen` owns the scroller and hands out no ref, and the tapped row also
    // answers where it stands (see `ScheduledExamRow`).
    const formBelowGroup = rest.some((exam) => exam.uuid === editingUuid);

    const form = (
        <StateExamDateForm
            // Remounted per target so the draft seeds from the exam being
            // moved, not from the previous one.
            key={editingUuid ?? 'new'}
            courseUuid={uuid}
            exam={editing ?? undefined}
            onDone={() => setEditing(null)}
            onCancel={() => setEditing(null)}
        />
    );

    return (
        <KeyboardAvoiding className="flex-1">
            {/* The native stack header owns the top inset, so only guard the bottom. */}
            <Screen
                edges={['bottom']}
                scroll
                onRefresh={refetch}
                className="pb-6"
            >
                <Stack.Screen options={{ title: 'Egzaminy' }} />

                {/* Outside QueryState on purpose, as on the sibling `jazdy`
                    screen: a failed fetch otherwise leaves one sentence and a
                    retry button, with nothing on screen saying which course
                    failed to load. */}
                <ScreenHeader
                    // A licence category is exactly what the plate is for.
                    // Without the course there is no category, and an invented
                    // letter would be decoration.
                    plate={course?.category}
                    eyebrow={course?.school.name}
                    title={
                        course?.courseLabel?.trim() ||
                        (course ? `Kategoria ${course.category}` : 'Twój kurs')
                    }
                    // Two counts of the rows below, and nothing derived from
                    // them: "Zaplanowane" is the group of booked dates and
                    // "Zdane" is the server's own PASSED. Neither states a
                    // readiness, a pass rate or an attendance the payload does
                    // not carry.
                    stats={
                        exams && exams.length > 0
                            ? [
                                  {
                                      label: 'Zaplanowane',
                                      value: String(scheduled.length),
                                  },
                                  {
                                      label: 'Zdane',
                                      value: String(passedCount),
                                  },
                              ]
                            : []
                    }
                />

                {/* The rows run edge to edge, so this Screen carries no page
                    inset and every block inside pays for its own. QueryState
                    pads neither its skeleton nor its error, so the inset is
                    given back in exactly the two states that need it. */}
                <View className={cn((isLoading || !!error) && 'px-5 pt-5')}>
                    <QueryState
                        skeleton="list"
                        loadingLabel="Wczytuję egzaminy"
                        isLoading={isLoading}
                        isError={!!error}
                        onRetry={refetch}
                        errorText="Nie udało się wczytać egzaminów."
                    >
                        {next && (
                            <NextExamCard
                                exam={next}
                                onEdit={
                                    canEdit(next)
                                        ? () => setEditing(next)
                                        : undefined
                                }
                            />
                        )}

                        {exams?.length === 0 && (
                            <EmptyState
                                icon={GraduationCap}
                                title="Brak egzaminów"
                                description="Nie masz jeszcze zaplanowanych ani zapisanych egzaminów."
                            />
                        )}

                        {!formBelowGroup && form}

                        {rest.length > 0 && (
                            <Group title="Pozostałe terminy">
                                {rest.map((exam, index) => (
                                    <ScheduledExamRow
                                        key={exam.uuid}
                                        exam={exam}
                                        selected={exam.uuid === editingUuid}
                                        last={index === rest.length - 1}
                                        onEdit={
                                            canEdit(exam)
                                                ? () => setEditing(exam)
                                                : undefined
                                        }
                                    />
                                ))}
                            </Group>
                        )}

                        {/* Said once for the whole group instead of a button on
                            every row, which would multiply the chrome by the
                            number of dates. */}
                        {rest.some(canEdit) && (
                            <Text className="px-5 pt-2 text-caption text-muted-foreground">
                                Dotknij terminu, aby go zmienić.
                            </Text>
                        )}

                        {formBelowGroup && form}

                        {finished.length > 0 && (
                            // Not "Za nami": a cancelled exam keeps whatever
                            // date it was booked for, so one of these rows can
                            // still be in the future, and a title claiming it
                            // is behind the reader would be wrong about exactly
                            // that row.
                            <Group title="Zakończone">
                                {finished.map((exam, index) => (
                                    <FinishedExamRow
                                        key={exam.uuid}
                                        exam={exam}
                                        last={index === finished.length - 1}
                                    />
                                ))}
                            </Group>
                        )}
                    </QueryState>
                </View>
            </Screen>
        </KeyboardAvoiding>
    );
}

/**
 * The nearest booked date, as the one object of the screen.
 *
 * It carries the marker and the elevation, and it is the only card in the list
 * that does (DESIGN.md section 5 point 2). The countdown answers the question
 * the learner opened the screen with, and the date stays underneath it, because
 * "za 10 dni" is not something anyone can write on a calendar.
 *
 * A date already behind keeps its SCHEDULED status until the school records a
 * result, so the label says the term has passed rather than calling a date in
 * the past the nearest upcoming exam. The headline falls back to the date
 * itself, because a countdown running backwards would be a fake one.
 */
function NextExamCard({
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
    // The learner types this themselves in the form below, where the field is
    // labelled "Notatka" and the placeholder is "Np. WORD Kraków", so it is
    // normally the centre. Dropping it would leave a note readable only by
    // reopening the form that wrote it.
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
            {/* One target for the screen reader instead of five fragments; the
                button stays separately focusable because it sits outside this
                node. An explicit label replaces the child Text rather than
                accumulating it, so every line rendered inside is named here
                too, the note included. */}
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

/**
 * A booked date that is not the nearest one, as a row rather than a card.
 *
 * Every row in this group has the same status, so a badge on each would carry
 * nothing: what differs is the day, the hour and the note, and that is what the
 * row shows. The note is the exam centre the learner typed into the form on
 * this very screen, so it belongs on the row and inside its label. Without it a
 * learner with a theory date at WORD Kraków and a practical one at WORD
 * Wieliczka reads the centre on the hero and nothing at all on the second date.
 *
 * The whole row is the target instead of a button on its end, because a
 * trailing action per row multiplies the chrome by the number of rows. The row
 * takes the selected surface the moment it is tapped, so opening the form
 * always answers at the point of the tap, even when the form itself sits a
 * couple of rows further down.
 */
function ScheduledExamRow({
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

/**
 * An exam that is over, as the record it is.
 *
 * A theory exam carries a 0-74 point score that exists nowhere else in the app,
 * so it rides on the row. The practical pass flag does not: `practicePassed`
 * says exactly what the status word beside it already says, and printing both
 * only invites the reader to look for a difference between them.
 *
 * The outcome is a word before it is a colour, so it survives a bad screen, a
 * colour-blind reader and a screen reader (DESIGN.md section 5).
 */
function FinishedExamRow({ exam, last }: { exam: CourseExam; last: boolean }) {
    const when = exam.scheduledAt
        ? formatDateTime(exam.scheduledAt)
        : 'Termin nieustalony';
    const note = exam.resultNote.trim();
    const outcome = [
        STATUS_LABEL[exam.status],
        exam.examType === 'THEORY' && exam.theoryPoints !== null
            ? `Wynik: ${exam.theoryPoints}/74`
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

/**
 * The learner books or moves their own WORD date (L26-EGZ-01).
 *
 * The register hands out the slot; the school only needs to be told about it,
 * and until this existed the learner had to phone the office to pass it on.
 * This is the whole self-service: type, date, hour, and an optional note for
 * which centre it is.
 *
 * Editing an existing date reuses the same form rather than adding a second
 * one, because "przenieśli mnie na 20." is the same sentence as "mam termin".
 * It lives on the screen instead of in a component of its own: it is the single
 * decision this screen offers, and the screen is what places it next to
 * whatever opened it.
 */
function StateExamDateForm({
    courseUuid,
    exam,
    onDone,
    onCancel,
}: {
    courseUuid: string;
    /** The exam being moved, or nothing when a new date is being added. */
    exam?: CourseExam;
    onDone: () => void;
    onCancel: () => void;
}) {
    const queryClient = useQueryClient();
    const [draft, setDraft] = useState<StateExamDraft>(() =>
        exam
            ? {
                  examType: exam.examType,
                  ...fromScheduledAt(exam.scheduledAt),
                  resultNote: exam.resultNote,
              }
            : EMPTY_STATE_EXAM_DRAFT,
    );
    const [invalid, setInvalid] = useState<DraftError | null>(null);
    const [error, setError] = useState<string | null>(null);

    const save = useMutation({
        mutationFn: () => {
            const payload = toStateExamPayload(draft);
            return exam
                ? updateStateExam(courseUuid, exam.uuid, payload)
                : createStateExam(courseUuid, payload);
        },
        onSuccess: () => {
            setError(null);
            if (!exam) setDraft(EMPTY_STATE_EXAM_DRAFT);
            void queryClient.invalidateQueries({
                queryKey: ['my-course', courseUuid, 'exams'],
            });
            onDone();
        },
        onError: (cause) =>
            setError(
                apiErrorMessage(cause, {
                    fallback:
                        'Nie udało się zapisać egzaminu. Spróbuj ponownie.',
                }),
            ),
    });

    const submit = () => {
        const problem = validateStateExamDraft(draft);
        setInvalid(problem);
        if (problem) return;
        setError(null);
        save.mutate();
    };

    const set = (patch: Partial<StateExamDraft>) => {
        setInvalid(null);
        setDraft((current) => ({ ...current, ...patch }));
    };

    return (
        // `quiet` rather than a second bordered card: the hero above names the
        // object of the screen, and a card with the same edge next to it would
        // take that rank away from both (DESIGN.md section 5 point 1). This one
        // is the tool, not the object.
        <Card weight="quiet" className="mx-5 mt-5 gap-3">
            <Text weight="bold">
                {exam ? 'Zmień termin WORD' : 'Dodaj termin WORD'}
            </Text>
            {/* Which date is being moved, because the trigger can be a row the
                reader has already scrolled past. */}
            {exam && (
                <Text className="text-caption text-muted-foreground">
                    {`Przenosisz: ${exam.label}`}
                </Text>
            )}
            <Text className="text-caption text-muted-foreground">
                Wynik egzaminu państwowego wpisuje ośrodek, nie kursant. Tutaj
                podajesz sam termin.
            </Text>

            <Field label="Typ egzaminu">
                {/* One control, not two full-width buttons: two buttons side by
                    side read as two actions rather than as one question with
                    two answers. */}
                <SegmentedControl
                    options={TYPE_OPTIONS}
                    value={draft.examType}
                    onChange={(examType) => set({ examType })}
                    disabled={save.isPending}
                />
            </Field>

            <DateTimeField
                label="Data"
                mode="date"
                value={draft.date}
                onChange={(date) => set({ date })}
                disabled={save.isPending}
                error={invalid?.field === 'date' ? invalid.message : undefined}
            />
            <DateTimeField
                label="Godzina"
                mode="time"
                value={draft.time}
                onChange={(time) => set({ time })}
                disabled={save.isPending}
                error={invalid?.field === 'time' ? invalid.message : undefined}
            />

            <Field label="Notatka">
                <Input
                    value={draft.resultNote}
                    onChangeText={(resultNote) => set({ resultNote })}
                    placeholder="Np. WORD Kraków"
                    editable={!save.isPending}
                />
            </Field>

            {error !== null && (
                <Text
                    className="text-dense text-destructive"
                    accessibilityRole="alert"
                >
                    {error}
                </Text>
            )}

            <Button loading={save.isPending} onPress={submit}>
                {exam ? 'Zapisz nowy termin' : 'Zapisz termin'}
            </Button>

            {/* A way back out of the edit mood. Without it a tap on a row is a
                one-way door: the form stays seeded with that exam until the
                save succeeds. */}
            {exam && (
                <Button
                    variant="ghost"
                    size="sm"
                    disabled={save.isPending}
                    onPress={onCancel}
                >
                    Anuluj zmianę
                </Button>
            )}
        </Card>
    );
}

/**
 * Chronological order: `1` puts the nearest date first, `-1` the most recent.
 *
 * A date nobody has set yet sorts last whichever way the list runs. It is
 * neither the next exam nor the last one, and letting it lead would open the
 * screen on the single row that answers nothing.
 */
function byScheduledAt(direction: 1 | -1) {
    return (a: CourseExam, b: CourseExam): number => {
        const left = instantOf(a);
        const right = instantOf(b);
        if (left === null || right === null) {
            return (left === null ? 1 : 0) - (right === null ? 1 : 0);
        }
        return (left - right) * direction;
    };
}

function instantOf(exam: CourseExam): number | null {
    if (!exam.scheduledAt) return null;
    const at = Date.parse(exam.scheduledAt);
    return Number.isNaN(at) ? null : at;
}

/**
 * The exam's day and hour on the school's clock, whatever the phone is set to.
 *
 * A WORD slot is a Warsaw wall-clock time read off a printout, so a learner
 * checking it from a phone set to London must not be shown a different hour
 * (L26-MOB-B01).
 */
function warsawSlot(iso: string | null): { day: string; time: string } | null {
    if (!iso) return null;
    const at = new Date(iso);
    if (Number.isNaN(at.getTime())) return null;
    return { day: toWarsawISODate(at), time: toWarsawClockTime(at) };
}

/**
 * Whole calendar days from today to `day`, both read on the school's clock.
 *
 * Both sides are anchored at `T00:00:00Z`, so this counts days on a calendar
 * rather than 24-hour blocks: an exam tomorrow morning is "jutro" whether it is
 * twenty hours away or thirty, and the count does not slip by one when the
 * clocks change between today and the exam.
 */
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
