import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check } from 'lucide-react-native';

import {
    Badge,
    Button,
    Card,
    Field,
    Group,
    Heading,
    Input,
    QueryState,
    Row,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import {
    canRequestFor,
    groupAmendments,
    validateAmendment,
} from '@/features/documentation/amendmentState';
import {
    confirmStudentSignature,
    fetchAmendments,
    fetchAuditLog,
    fetchLessonDocumentation,
    lockOfficialEntry,
    requestAmendment,
    signAsInstructor,
    type LessonAmendment,
    type LessonAuditEntry,
    type LessonDocumentation,
    type LessonOfficialEntry,
} from '@/features/documentation/api';
import {
    getDocumentationStep,
    getMissingFields,
    getStepCopy,
    type DocumentationStep,
} from '@/features/documentation/entrySteps';
import { formatLessonTime } from '@/features/lessons/status';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { apiErrorMessage } from '@/lib/api/errorMessage';
import { cn } from '@/lib/cn';
import { formatDate, formatDateTime } from '@/lib/date';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

const EMPTY_DRAFT = { fieldName: '', newValue: '', reason: '' };

// The backend lowercases the amendment status (LessonEntryAmendmentSerializer)
// and sends its own label beside it, so the client chooses the tone and the
// glyph and never the wording.
const AMENDMENT_TONE: Record<
    string,
    'pending' | 'success' | 'destructive' | undefined
> = {
    pending: 'pending',
    approved: 'success',
    rejected: 'destructive',
};

/**
 * The lesson card, filled in and signed where the lesson happened.
 *
 * This is the scenario the module exists for: the instructor closes the lesson
 * at the kerb, signs, hands the phone to the learner, who signs the same card.
 * The regulation asks for both signatures after every lesson (§ 8 ust. 1) and
 * accepts an identifier and password issued by this system as the signature
 * (§ 6 ust. 7), so there is nothing to draw here, only somebody logged in
 * confirming.
 *
 * So the screen answers one question and answers it first: what has to happen
 * now for this card to be finished. That answer is the only card on the screen
 * and it holds the only button. Everything under it is the record, and a record
 * is rows. This used to be five containers of equal weight, which put the
 * signing button below an eight-row table and off the first screenful of a
 * 390 dp phone, in the one moment two people are standing beside a car.
 *
 * Scope is the backend's: a member who only teaches reaches their own lessons.
 */
export default function LessonDocumentationScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const access = useSchoolAccess('action:view_lesson_documentation');
    const schoolUuid = access.schoolUuid;
    const queryClient = useQueryClient();
    const [error, setError] = useState<string | null>(null);

    const documentation = useQuery({
        queryKey: ['lesson-documentation', schoolUuid, uuid],
        queryFn: () => fetchLessonDocumentation(schoolUuid as string, uuid),
        enabled: !!schoolUuid && !!uuid,
    });
    useAuthErrorSignOut(documentation.error);

    // Corrections and the trail only mean anything once the entry is locked;
    // before that the instructor edits it directly, so fetching them early
    // would be two requests for two empty lists.
    const isLocked = Boolean(documentation.data?.officialEntry?.lockedAt);

    const amendments = useQuery({
        queryKey: ['lesson-amendments', schoolUuid, uuid],
        queryFn: () => fetchAmendments(schoolUuid as string, uuid),
        enabled: !!schoolUuid && !!uuid && isLocked,
    });

    const audit = useQuery({
        queryKey: ['lesson-audit', schoolUuid, uuid],
        queryFn: () => fetchAuditLog(schoolUuid as string, uuid),
        enabled: !!schoolUuid && !!uuid && isLocked,
    });

    const apply = (updated: LessonDocumentation | unknown) => {
        setError(null);
        if (updated && typeof updated === 'object' && 'lesson' in updated) {
            queryClient.setQueryData(
                ['lesson-documentation', schoolUuid, uuid],
                updated,
            );
        } else {
            void documentation.refetch();
        }
        // Lists that count outstanding paperwork just changed. The queue of
        // lessons still waiting for a signature is one of those lists and was
        // missing here: signing a card left it in "Do uzupełnienia".
        void queryClient.invalidateQueries({ queryKey: ['school-dashboard'] });
        void queryClient.invalidateQueries({
            queryKey: ['school-lesson-list'],
        });
        void queryClient.invalidateQueries({
            queryKey: ['school-documentation-outstanding'],
        });
    };

    const signInstructor = useMutation({
        mutationFn: () => signAsInstructor(schoolUuid as string, uuid),
        onSuccess: apply,
        onError: (cause) =>
            setError(
                apiErrorMessage(cause, {
                    fallback:
                        'Nie udało się złożyć podpisu instruktora. Spróbuj ponownie.',
                }),
            ),
    });
    const signStudent = useMutation({
        mutationFn: () => confirmStudentSignature(schoolUuid as string, uuid),
        onSuccess: apply,
        onError: (cause) =>
            setError(
                apiErrorMessage(cause, {
                    fallback:
                        'Nie udało się potwierdzić podpisu kursanta. Spróbuj ponownie.',
                }),
            ),
    });
    const lock = useMutation({
        mutationFn: () => lockOfficialEntry(schoolUuid as string, uuid),
        onSuccess: apply,
        onError: (cause) =>
            setError(
                apiErrorMessage(cause, {
                    fallback:
                        'Nie udało się zamknąć karty zajęć. Spróbuj ponownie.',
                }),
            ),
    });

    const busy =
        signInstructor.isPending || signStudent.isPending || lock.isPending;

    // The gesture people try when a signature fails. It has to reach every list
    // on the screen and not only the card: once the entry is locked, the trail
    // and the corrections are the parts that keep changing.
    const refresh = () =>
        Promise.all([
            documentation.refetch(),
            ...(isLocked ? [amendments.refetch(), audit.refetch()] : []),
        ]);

    const data = documentation.data;
    const entry = data?.officialEntry ?? null;
    const step = data ? getDocumentationStep(data) : null;

    return (
        <Screen scroll edges={['bottom']} className="pb-6" onRefresh={refresh}>
            <Stack.Screen options={{ title: 'Karta zajęć' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do dokumentacji jazd."
            >
                <QueryState
                    skeleton="detail"
                    loadingLabel="Wczytuję kartę zajęć"
                    isLoading={documentation.isLoading}
                    isError={!!documentation.error}
                    onRetry={documentation.refetch}
                    errorText="Nie udało się wczytać karty zajęć."
                >
                    {data && step && (
                        <View>
                            <ScreenHeader
                                // The one short sanctioned fact this object
                                // carries: the licence category the lesson was
                                // driven in, whole, never a person's initial.
                                plate={data.lesson.category || undefined}
                                eyebrow={lessonWhen(data.lesson)}
                                title={data.lesson.studentName}
                                stats={headerStats(entry)}
                            />

                            <NextStepCard
                                documentation={data}
                                step={step}
                                busy={busy}
                                error={error}
                                onSignInstructor={() => signInstructor.mutate()}
                                onSignStudent={() => signStudent.mutate()}
                                onLock={() => lock.mutate()}
                            />

                            {entry && (
                                <>
                                    <SignatureGroup entry={entry} />
                                    <EntryGroup entry={entry} step={step} />
                                </>
                            )}

                            {isLocked && (
                                <>
                                    <CorrectionsGroup
                                        amendments={
                                            amendments.data?.items ?? []
                                        }
                                    />
                                    {data.permissions
                                        .canCorrectOfficialEntry && (
                                        <CorrectionRequest
                                            schoolUuid={schoolUuid as string}
                                            lessonUuid={uuid}
                                            fields={
                                                amendments.data?.fields ?? {}
                                            }
                                            amendments={
                                                amendments.data?.items ?? []
                                            }
                                        />
                                    )}
                                    <AuditGroup
                                        entries={audit.data?.items ?? []}
                                        totalCount={audit.data?.totalCount ?? 0}
                                    />
                                </>
                            )}
                        </View>
                    )}
                </QueryState>
            </SchoolGate>
        </Screen>
    );
}

/**
 * What has to happen now, as the only card and the only button on the screen.
 *
 * One button at a time, in the order the regulation sets: the instructor signs
 * their own record, then the learner signs the same card on the same phone,
 * then it is locked. Showing all three at once would invite signing on behalf
 * of somebody who is standing right there, the exact thing a two-party
 * signature exists to prevent.
 *
 * The learner's confirmation is deliberately blunt about whose signature it is.
 * The phone belongs to the instructor, so the sentence has to make clear that
 * the person holding it right now is the learner.
 *
 * A failed signature is reported inside this card, directly above the button
 * that failed. It used to sit loose in the gap between two containers, which is
 * the one place on a screen nobody reads.
 */
function NextStepCard({
    documentation,
    step,
    busy,
    error,
    onSignInstructor,
    onSignStudent,
    onLock,
}: {
    documentation: LessonDocumentation;
    step: DocumentationStep;
    busy: boolean;
    error: string | null;
    onSignInstructor: () => void;
    onSignStudent: () => void;
    onLock: () => void;
}) {
    const copy = getStepCopy(step);
    const entry = documentation.officialEntry;
    const canSign = documentation.permissions.canSignOfficialEntry;

    return (
        // The single marker on this screen, on the single lifted card: what is
        // not a row is the one thing asking for a decision.
        <Card weight="hero" marker className="mx-5 mt-5 gap-3">
            {entry && (
                <Badge variant={entry.lockedAt ? 'success' : 'pending'}>
                    {entry.statusLabel}
                </Badge>
            )}

            <View className="gap-1">
                <Heading className="text-section">{copy.title}</Heading>
                <Text className="text-dense text-muted-foreground">
                    {copy.description}
                </Text>
            </View>

            {error && (
                <Text
                    className="text-dense text-destructive"
                    accessibilityRole="alert"
                >
                    {error}
                </Text>
            )}

            {step === 'awaiting-instructor' && canSign && (
                <Button
                    size="lg"
                    loading={busy}
                    onPress={() =>
                        confirmAction(
                            'Podpisać kartę zajęć?',
                            'Podpisujesz jako instruktor prowadzący tę jazdę. Podpis jest wpisem do dokumentacji szkolenia.',
                            'Podpisuję',
                            onSignInstructor,
                        )
                    }
                >
                    Podpisz jako instruktor
                </Button>
            )}

            {step === 'awaiting-student' && canSign && (
                <Button
                    size="lg"
                    loading={busy}
                    onPress={() =>
                        confirmAction(
                            'Potwierdzenie kursanta',
                            'Ten podpis składa KURSANT, nie instruktor. Jeśli trzymasz telefon jako instruktor, oddaj go kursantowi.',
                            'Potwierdzam jako kursant',
                            onSignStudent,
                        )
                    }
                >
                    Podpis kursanta
                </Button>
            )}

            {step === 'ready-to-lock' &&
                documentation.permissions.canLockOfficialEntry && (
                    <Button
                        size="lg"
                        variant="outline"
                        loading={busy}
                        onPress={() =>
                            confirmAction(
                                'Zamknąć kartę zajęć?',
                                'Po zamknięciu wpisu nie da się go już edytować. Zmiana będzie wymagała korekty z uzasadnieniem, zatwierdzanej przez szkołę.',
                                'Zamykam',
                                onLock,
                            )
                        }
                    >
                        Zamknij kartę
                    </Button>
                )}

            {!canSign && step !== 'locked' && step !== 'not-completed' && (
                <Text className="text-dense text-muted-foreground">
                    Podpis składa instruktor prowadzący tę jazdę.
                </Text>
            )}
        </Card>
    );
}

/**
 * When each party signed, and whether the card is closed.
 *
 * Rows rather than the three loose sentences this was, because a missing
 * signature has to be visible as a blank in a column of three. A line that is
 * simply absent says nothing at all to somebody scanning for what is left.
 */
function SignatureGroup({ entry }: { entry: LessonOfficialEntry }) {
    return (
        <Group title="Podpisy">
            <Row
                label="Instruktor"
                value={
                    entry.instructorSignedAt
                        ? formatDateTime(entry.instructorSignedAt)
                        : 'Brak podpisu'
                }
            />
            <Row
                label="Kursant"
                value={
                    entry.studentSignedAt
                        ? formatDateTime(entry.studentSignedAt)
                        : 'Brak podpisu'
                }
            />
            <Row
                label="Zamknięcie"
                value={
                    entry.lockedAt
                        ? formatDateTime(entry.lockedAt)
                        : 'Karta otwarta'
                }
                last={!entry.lockedAt || !entry.lockedByName}
            />
            {/* Its own row rather than a hint beside the timestamp: a name and
                a date sharing one right-hand column squeeze each other, and
                this column is the one people compare down. */}
            {entry.lockedAt && entry.lockedByName ? (
                <Row label="Zamknięta przez" value={entry.lockedByName} last />
            ) : null}
        </Group>
    );
}

/**
 * The official entry as it will be printed (załącznik nr 5).
 *
 * Everything here is a snapshot the backend took when the lesson closed, and
 * none of it is editable on the phone: that is the point of a snapshot. A
 * vehicle sold next month must not silently rewrite what a card from July says
 * was driven, which is also why the learner and the category stay here instead
 * of being replaced by the header, whose values are the lesson's live ones.
 *
 * A field the entry does not carry says so, and says so in red only while it is
 * the reason the card cannot be signed. `getMissingFields` is that same list,
 * so the screen never invents its own idea of what a signature requires.
 */
function EntryGroup({
    entry,
    step,
}: {
    entry: LessonOfficialEntry;
    step: DocumentationStep;
}) {
    const rows = entryRows(entry);
    const blocking = new Set<string>(
        step === 'missing-data' ? getMissingFields(entry) : [],
    );

    return (
        <Group title="Karta przeprowadzonych zajęć">
            {rows.map((row, index) => (
                <Row
                    key={row.field}
                    label={row.label}
                    value={row.value || 'Brak danych'}
                    danger={blocking.has(row.field)}
                    last={index === rows.length - 1}
                />
            ))}
        </Group>
    );
}

/**
 * Corrections filed against this locked entry, the open ones first.
 *
 * A pending request is the only kind anybody can still do something about
 * (namely wait, and not file a duplicate), so it sorts above the settled ones
 * rather than arriving in whatever order the list came back in.
 */
function CorrectionsGroup({
    amendments,
}: {
    amendments: readonly LessonAmendment[];
}) {
    const { pending, settled } = groupAmendments(amendments);
    const ordered = [...pending, ...settled];
    if (ordered.length === 0) return null;

    return (
        <Group title="Zgłoszone korekty">
            {ordered.map((amendment, index) => {
                const resolved = settledLine(amendment);

                return (
                    <View
                        key={amendment.uuid}
                        className={cn(
                            'gap-1.5 px-5 py-3',
                            index < ordered.length - 1 &&
                                'border-b border-border',
                        )}
                    >
                        <View className="flex-row items-center justify-between gap-3">
                            <Text weight="bold" className="shrink text-dense">
                                {amendment.fieldLabel}
                            </Text>
                            <Badge
                                variant={
                                    AMENDMENT_TONE[amendment.status] ??
                                    'default'
                                }
                            >
                                {amendment.statusLabel}
                            </Badge>
                        </View>

                        <Text className="text-dense">
                            {`Nowa wartość: ${amendment.newValue}`}
                        </Text>

                        {amendment.reason ? (
                            <Text className="text-caption text-muted-foreground">
                                {amendment.reason}
                            </Text>
                        ) : null}

                        {amendment.resolutionNote ? (
                            <Text className="text-dense">
                                {`Odpowiedź szkoły: ${amendment.resolutionNote}`}
                            </Text>
                        ) : null}

                        <Text
                            className="text-caption text-muted-foreground"
                            style={{ fontVariant: ['tabular-nums'] }}
                        >
                            {filedLine(amendment)}
                        </Text>

                        {resolved ? (
                            <Text
                                className="text-caption text-muted-foreground"
                                style={{ fontVariant: ['tabular-nums'] }}
                            >
                                {resolved}
                            </Text>
                        ) : null}
                    </View>
                );
            })}
        </Group>
    );
}

/**
 * Asking the school to change one field of a locked entry.
 *
 * Nothing here writes the record. A locked entry is append-only, so this files
 * a request that somebody at the school approves or rejects, which is why the
 * form asks for a reason rather than just a value: the reason is the half a
 * reviewer actually decides on.
 *
 * Which field is one question with one answer, so it is a list of rows with a
 * check on the chosen one. It was a row of pills, which reads as several
 * independent switches, and the backend's own labels ("Numer rejestracyjny
 * pojazdu", among ten of them) never fitted a pill anyway. A field whose
 * correction is already pending now says so in words instead of being dimmed
 * for a reason the reader had to guess.
 *
 * The list of correctable fields comes from the same map the write validates
 * against, so the form cannot offer a field the POST would refuse.
 */
function CorrectionRequest({
    schoolUuid,
    lessonUuid,
    fields,
    amendments,
}: {
    schoolUuid: string;
    lessonUuid: string;
    fields: Record<string, string>;
    amendments: readonly LessonAmendment[];
}) {
    const colors = useThemeColors();
    const queryClient = useQueryClient();
    const [draft, setDraft] = useState(EMPTY_DRAFT);
    const [error, setError] = useState<string | null>(null);

    const submit = useMutation({
        mutationFn: () =>
            requestAmendment(schoolUuid, lessonUuid, {
                fieldName: draft.fieldName,
                newValue: draft.newValue.trim(),
                reason: draft.reason.trim(),
            }),
        onSuccess: () => {
            setError(null);
            setDraft(EMPTY_DRAFT);
            void queryClient.invalidateQueries({
                queryKey: ['lesson-amendments', schoolUuid, lessonUuid],
            });
            void queryClient.invalidateQueries({
                queryKey: ['lesson-audit', schoolUuid, lessonUuid],
            });
        },
        onError: (cause) =>
            setError(
                apiErrorMessage(cause, {
                    fallback: 'Nie udało się wysłać korekty. Spróbuj ponownie.',
                }),
            ),
    });

    const send = () => {
        const problem = validateAmendment(draft);
        if (problem) {
            setError(problem);
            return;
        }
        submit.mutate();
    };

    const entries = Object.entries(fields);
    if (entries.length === 0) return null;

    return (
        <Group title="Poproś o korektę">
            <View className="border-b border-border px-5 py-3">
                <Text className="text-dense text-muted-foreground">
                    Wpis jest zamknięty, więc nie zmieniasz go wprost, zgłaszasz
                    poprawkę, którą zatwierdza szkoła.
                </Text>
            </View>

            <View accessibilityRole="radiogroup">
                {entries.map(([fieldName, label]) => {
                    const blocked = !canRequestFor(fieldName, amendments);
                    const disabled = blocked || submit.isPending;
                    const selected = draft.fieldName === fieldName;

                    return (
                        <Pressable
                            key={fieldName}
                            accessibilityRole="radio"
                            accessibilityState={{ selected, disabled }}
                            accessibilityLabel={label}
                            disabled={disabled}
                            onPress={() =>
                                setDraft((current) => ({
                                    ...current,
                                    fieldName,
                                }))
                            }
                            className="min-h-[44px] flex-row items-center gap-3 border-b border-border px-5 py-3 active:bg-muted"
                        >
                            <Text
                                className={cn(
                                    'flex-1 text-dense',
                                    disabled && 'text-muted-foreground',
                                )}
                            >
                                {label}
                            </Text>
                            {blocked && (
                                <Text className="text-caption text-muted-foreground">
                                    Korekta już zgłoszona
                                </Text>
                            )}
                            {selected && (
                                <Check size={18} color={colors.primary} />
                            )}
                        </Pressable>
                    );
                })}
            </View>

            <View className="gap-3 px-5 py-4">
                <Field label="Nowa wartość">
                    <Input
                        value={draft.newValue}
                        onChangeText={(newValue) =>
                            setDraft((current) => ({ ...current, newValue }))
                        }
                        maxLength={2000}
                        editable={!submit.isPending}
                    />
                </Field>

                <Field label="Powód korekty">
                    <Input
                        value={draft.reason}
                        onChangeText={(reason) =>
                            setDraft((current) => ({ ...current, reason }))
                        }
                        multiline
                        maxLength={2000}
                        placeholder="Np. wpisano 90 minut, jazda trwała 120, pomyłka przy zamykaniu."
                        className="min-h-[80px] py-3"
                        editable={!submit.isPending}
                        textAlignVertical="top"
                    />
                </Field>

                {error && (
                    <Text
                        className="text-dense text-destructive"
                        accessibilityRole="alert"
                    >
                        {error}
                    </Text>
                )}

                <Button loading={submit.isPending} onPress={send}>
                    Zgłoś korektę
                </Button>
            </View>
        </Group>
    );
}

/**
 * Who touched this card, and when.
 *
 * Read-only by construction: an audit log a client could write would not be
 * one. It exists because the entry is destroyed after its retention period
 * while the trail survives, so this is what remains as dated proof that a
 * signature or a correction happened at all.
 *
 * The timestamps run in their own right-hand column with tabular figures. That
 * column is the whole difference between a log and a paragraph, and this screen
 * is the one place in the app that renders a legal record.
 *
 * The list is capped at thirty and says so when there is more. A trail that
 * silently shows the last thirty of two hundred is worse than one that admits
 * it, because it reads as the whole history.
 */
function AuditGroup({
    entries,
    totalCount,
}: {
    entries: readonly LessonAuditEntry[];
    totalCount: number;
}) {
    if (entries.length === 0) return null;
    const truncated = totalCount > entries.length;

    return (
        <Group title="Dziennik dostępów">
            {entries.map((entry, index) => {
                const who = [entry.actorName, entry.membershipPosition]
                    .filter(Boolean)
                    .join(' · ');

                return (
                    <View
                        key={entry.uuid}
                        className={cn(
                            'flex-row items-start justify-between gap-3 px-5 py-3',
                            (truncated || index < entries.length - 1) &&
                                'border-b border-border',
                        )}
                    >
                        <View className="flex-1 gap-0.5">
                            <Text className="text-dense">
                                {entry.actionLabel}
                            </Text>
                            {who ? (
                                <Text className="text-caption text-muted-foreground">
                                    {who}
                                </Text>
                            ) : null}
                        </View>
                        <Text
                            className="text-caption text-muted-foreground"
                            style={{ fontVariant: ['tabular-nums'] }}
                        >
                            {formatDateTime(entry.createdAt)}
                        </Text>
                    </View>
                );
            })}

            {truncated && (
                <View className="px-5 py-3">
                    <Text className="text-caption text-muted-foreground">
                        {`Pokazano ${entries.length} z ${totalCount} wpisów. Pełny dziennik jest w panelu szkoły.`}
                    </Text>
                </View>
            )}
        </Group>
    );
}

/**
 * The lesson this card belongs to, as one line: the date, then the hours.
 *
 * The backend sends HH:MM:SS, and no lesson is scheduled to the second, so the
 * seconds go through the house helper rather than onto the first line of the
 * screen.
 */
function lessonWhen(lesson: LessonDocumentation['lesson']): string {
    const hours = `${formatLessonTime(lesson.startTime)}-${formatLessonTime(
        lesson.endTime,
    )}`;
    return `${formatDate(lesson.date)}, ${hours}`;
}

/**
 * The two facts the header carries beside the plate.
 *
 * "Podpisy 1 / 2" is the number this screen exists for: it says how far the
 * card is from being finished before anything else is read. There is nothing to
 * count until the backend has created the entry, so an unfinished lesson gets
 * no counters rather than a row of zeroes.
 */
function headerStats(entry: LessonOfficialEntry | null) {
    if (!entry) return [];

    const signed = [entry.instructorSignedAt, entry.studentSignedAt].filter(
        Boolean,
    ).length;

    return [
        { label: 'Podpisy', value: `${signed} / 2` },
        {
            label: 'Czas trwania',
            value:
                entry.durationMinutes === null
                    ? 'Brak'
                    : `${entry.durationMinutes} min`,
        },
    ];
}

type EntryRow = {
    field: keyof LessonOfficialEntry;
    label: string;
    value: string;
};

function entryRows(entry: LessonOfficialEntry): EntryRow[] {
    return [
        {
            field: 'studentNameSnapshot',
            label: 'Kursant',
            value: entry.studentNameSnapshot,
        },
        {
            field: 'categorySnapshot',
            label: 'Kategoria',
            value: entry.categorySnapshot,
        },
        {
            field: 'instructorNameSnapshot',
            label: 'Instruktor',
            value: entry.instructorNameSnapshot,
        },
        {
            field: 'instructorRecordNumberSnapshot',
            label: 'Nr ewidencyjny',
            value: entry.instructorRecordNumberSnapshot,
        },
        {
            field: 'vehicleRegistrationSnapshot',
            label: 'Pojazd',
            value: entry.vehicleRegistrationSnapshot,
        },
        {
            field: 'lessonDate',
            label: 'Data zajęć',
            value: entry.lessonDate ? formatDate(entry.lessonDate) : '',
        },
        {
            field: 'durationMinutes',
            label: 'Czas trwania',
            // Compared against null, not tested for truth: a zero is a value
            // the record carries, and "Brak danych" is a different claim.
            value:
                entry.durationMinutes === null
                    ? ''
                    : `${entry.durationMinutes} min`,
        },
        {
            field: 'practiceUnits',
            label: 'Godziny praktyki',
            value:
                entry.practiceUnits === null ? '' : String(entry.practiceUnits),
        },
    ];
}

/** When a correction was filed, and by whom. */
function filedLine(amendment: LessonAmendment): string {
    const when = formatDateTime(amendment.createdAt);
    return amendment.requestedByName
        ? `Zgłoszona ${when}, ${amendment.requestedByName}`
        : `Zgłoszona ${when}`;
}

/** When the school answered, and who answered. Null while it still owes one. */
function settledLine(amendment: LessonAmendment): string | null {
    if (!amendment.resolvedAt) return null;

    const when = formatDateTime(amendment.resolvedAt);
    return amendment.resolvedByName
        ? `Rozpatrzona ${when}, ${amendment.resolvedByName}`
        : `Rozpatrzona ${when}`;
}

function confirmAction(
    title: string,
    message: string,
    confirmLabel: string,
    onConfirm: () => void,
) {
    Alert.alert(title, message, [
        { text: 'Wróć', style: 'cancel' },
        { text: confirmLabel, onPress: onConfirm },
    ]);
}
