import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { GraduationCap } from 'lucide-react-native';

import {
    Button,
    Card,
    DateTimeField,
    EmptyState,
    Field,
    FormError,
    Group,
    Input,
    KeyboardAvoiding,
    QueryState,
    Screen,
    ScreenHeader,
    SegmentedControl,
    Text,
} from '@/components/ui';
import {
    FinishedExamRow,
    NextExamCard,
    ScheduledExamRow,
} from '@/features/courses/CourseExamRows';
import {
    createStateExam,
    fetchCourseExams,
    updateStateExam,
    type CourseExam,
} from '@/features/courses/api';
import { byScheduledAt } from '@/features/courses/examOrder';
import {
    EMPTY_STATE_EXAM_DRAFT,
    fromScheduledAt,
    toStateExamPayload,
    validateStateExamDraft,
    type DraftError,
    type StateExamDraft,
} from '@/features/courses/stateExamDraft';
import { useMyCourse } from '@/features/courses/useMyCourse';
import { apiErrorMessage } from '@/lib/api/errorMessage';
import { cn } from '@/lib/cn';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// An internal exam is the school's assessment, and a finished one has a result
// tied to its date, so neither is the learner's to move.
const canEdit = (exam: CourseExam) =>
    exam.examKind === 'STATE' && exam.status === 'SCHEDULED';

// The endpoint answers in flat `scheduledAt` order, which would put a two-year-old
// internal exam above next Thursday's state exam, so the screen ranks them itself.
// No status is re-derived from the clock; only the day count is computed.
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
        queryKey: keys.courses.exams(uuid),
        queryFn: () => fetchCourseExams(uuid),
        enabled: Boolean(uuid),
    });

    useAuthErrorSignOut(error);

    // Only the header plate's licence category: a failure leaves the exams rendered.
    const { data: course } = useMyCourse(uuid);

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

                {/* Outside QueryState, as on `jazdy`: a failed fetch would otherwise leave
                    no word of which course failed to load. */}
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

                {/* The rows run edge to edge, so the Screen has no page inset;
                    QueryState pads neither its skeleton nor its error, so those two get it back. */}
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

const TYPE_OPTIONS = [
    { value: 'THEORY', label: 'Teoria' },
    { value: 'PRACTICAL', label: 'Praktyka' },
] as const;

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
                queryKey: keys.courses.exams(courseUuid),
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
        // object of the screen, and a card with the same edge would take that rank
        // away from both. This one is the tool, not the object.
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

            {error !== null && <FormError>{error}</FormError>}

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
