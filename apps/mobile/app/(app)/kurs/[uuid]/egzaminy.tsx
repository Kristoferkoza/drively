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

// The same words the web panel prints, see `apps/web/src/lib/status/exams.ts`.
// A second copy in this app had already drifted to "Anulowany".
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

// An internal exam is the school's assessment, and a finished one has a result
// tied to its date, so neither is the learner's to move.
const canEdit = (exam: CourseExam) =>
    exam.examKind === 'STATE' && exam.status === 'SCHEDULED';

// The endpoint answers in a flat `scheduledAt` order, which would put a
// two-year-old internal exam above next Thursday's state exam, so the screen
// ranks them itself. No status is ever re-derived from the clock: `SCHEDULED`
// stays until the school records a result, and only the day count is computed.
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

    // The exams payload carries no licence category, which the header plate
    // needs. Same key as the course screen, so arriving from there is free, and
    // a failure leaves the exams rendered rather than gating the screen.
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
            // Not "N of M": a denominator drawn from rows that also hold
            // failures and cancellations would state a pass rate nobody sent.
            passedCount: all.filter((exam) => exam.status === 'PASSED').length,
        };
    }, [exams]);

    // An exam with no date sorts last, so a dateless `scheduled[0]` means there
    // is no nearest exam and every row belongs to the group below.
    const next = scheduled[0]?.scheduledAt ? scheduled[0] : undefined;
    const rest = next ? scheduled.slice(1) : scheduled;

    const editingUuid = editing?.uuid ?? null;
    // The form opens next to whatever opened it, so the answer to a tap is never
    // a screenful away. There is no scroll-to: `Screen` owns the scroller and
    // hands out no ref.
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
                    // Two counts of the rows below and nothing derived from
                    // them, so neither claims a readiness the payload lacks.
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
                            // Not "Za nami": a cancelled exam keeps its booked
                            // date, so a row here can still be in the future.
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

// The only marked card on the screen. The date stays under the countdown,
// because "za 10 dni" cannot be written on a calendar. A date already behind
// keeps its SCHEDULED status, so the headline falls back to the date rather
// than running the countdown backwards.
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

// Every row here shares one status, so what differs is the day, the hour and
// the note naming the exam centre. The whole row is the target, and it takes
// the selected surface on tap, because the form can open several rows below.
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

// A theory score exists nowhere else in the app, so it rides on the row.
// `practicePassed` does not: it repeats the status word beside it.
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

// The register hands out the slot and the school only needs to be told, so this
// form is the whole self-service: type, date, hour, and a note for the centre.
// Editing reuses it rather than adding a second form.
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

// `1` puts the nearest date first, `-1` the most recent. An exam with no date
// sorts last either way: it is neither the next one nor the last one.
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
