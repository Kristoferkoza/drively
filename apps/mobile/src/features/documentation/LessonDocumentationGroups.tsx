import { Alert, View } from 'react-native';

import {
    Badge,
    Button,
    Card,
    FormError,
    Group,
    Heading,
    Row,
    Text,
    listHairlines,
    mapRows,
} from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatDate, formatDateTime } from '@/lib/date';

import {
    type LessonAuditEntry,
    type LessonDocumentation,
    type LessonOfficialEntry,
} from './api';
import {
    getMissingFields,
    getStepCopy,
    type DocumentationStep,
} from './entrySteps';

// One button at a time, in the order the regulation sets. Showing all three would
// invite signing for somebody standing right there, which is what a two-party
// signature prevents.
export function NextStepCard({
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
    const entry = documentation.officialEntry;
    const canSign = documentation.permissions.canSignOfficialEntry;
    const copy = getStepCopy(step, canSign);
    const canConfirmStudent =
        documentation.permissions.canConfirmStudentSignature;
    // On the instructor's own step the copy already says who signs.
    const watchesOnly =
        !canConfirmStudent &&
        step !== 'awaiting-instructor' &&
        step !== 'locked' &&
        step !== 'not-completed';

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

            {error && <FormError>{error}</FormError>}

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

            {step === 'awaiting-student' && canConfirmStudent && (
                <Button
                    size="lg"
                    loading={busy}
                    onPress={() =>
                        confirmAction(
                            'Podpis papierowy kursanta',
                            'Odnotowujesz podpis, który kursant złożył na papierze. Podpis w systemie kursant składa sam, zalogowany na swoje konto.',
                            'Odnotuj podpis papierowy',
                            onSignStudent,
                        )
                    }
                >
                    Podpis papierowy kursanta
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

            {watchesOnly && (
                <Text className="text-dense text-muted-foreground">
                    Podpis składa instruktor prowadzący tę jazdę.
                </Text>
            )}
        </Card>
    );
}

// Rows, not sentences: a missing signature has to read as a blank in a column
// of three, and an absent line says nothing to somebody scanning.
export function SignatureGroup({ entry }: { entry: LessonOfficialEntry }) {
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

// The entry as it will be printed. Every value is a snapshot taken when the lesson
// closed, so a vehicle sold next month cannot rewrite what a card from July says.
// Missing fields turn red only while they block the signature.
export function EntryGroup({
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
            {mapRows(rows, (row, { last }) => (
                <Row
                    key={row.field}
                    label={row.label}
                    value={row.value || 'Brak danych'}
                    danger={blocking.has(row.field)}
                    last={last}
                />
            ))}
        </Group>
    );
}

// The entry is destroyed after its retention period while this trail survives, so
// it is the dated proof a signature happened. The list says so when it is capped at
// thirty: a silent cap reads as the whole history.
export function AuditGroup({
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
            {mapRows(entries, (entry, { last }) => {
                const who = [entry.actorName, entry.membershipPosition]
                    .filter(Boolean)
                    .join(' · ');

                return (
                    <View
                        key={entry.uuid}
                        className={cn(
                            'flex-row items-start justify-between gap-3 px-5 py-3',
                            listHairlines({ last: last && !truncated }),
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
