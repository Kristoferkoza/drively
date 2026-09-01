import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarPlus, Trash2 } from 'lucide-react-native';

import {
    Button,
    Card,
    DateTimeField,
    Field,
    Group,
    Heading,
    Input,
    KeyboardAvoiding,
    NavRow,
    QueryState,
    Screen,
    ScreenHeader,
    SegmentedControl,
    Text,
} from '@/components/ui';
import {
    createAvailabilityException,
    deleteAvailabilityException,
    fetchMyAvailability,
    type AvailabilityException,
} from '@/features/availability/api';
import {
    splitByDate,
    toPayload,
    validateDraft,
    type ExceptionDraft,
} from '@/features/availability/exceptionForm';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { apiErrorMessage } from '@/lib/api/errorMessage';
import { cn } from '@/lib/cn';
import { formatDate, formatDayHeader, toISODate } from '@/lib/date';
import { plural } from '@/lib/plural';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

const EMPTY_DRAFT: ExceptionDraft = {
    date: '',
    from: '08:00',
    to: '16:00',
    isAvailable: false,
    note: '',
};

// The panel's own two words for the two signs (web `defaultRowLabels` in
// AvailabilityDateExceptionsEditor), so the phone does not name the same state
// differently from the desk. They are also nouns rather than adjectives on
// purpose: "Niedostępny" is masculine, and half the instructors reading it are
// not.
const KIND_UNAVAILABLE = 'Niedostępność';
const KIND_EXTRA = 'Dodatkowy termin';

const KIND_OPTIONS = [
    { value: 'off', label: KIND_UNAVAILABLE },
    { value: 'extra', label: KIND_EXTRA },
] as const;

/**
 * Days off and extra hours, entered by the instructor rather than requested
 * from the office.
 *
 * The weekly plan lives in the school panel and does not move often; what moves
 * is a single Tuesday: a dentist, a sick day, a Saturday somebody offers to
 * take. Those are the same override with opposite sign, which is why one screen
 * writes both.
 *
 * The question somebody opens this on is "what is already different, and when",
 * and the screen used to answer it nowhere: three headings of equal weight, no
 * object named above them, and the state buried in a stack of cards below the
 * form. The header answers it now, in one line plus the next override's date,
 * hours and sign, so everything under it can be quieter than it was.
 *
 * The form still comes before the list, because this screen is where an
 * override is *written*: the place it is read is the week agenda on
 * `szkola/zajecia`, which paints these blocks onto real days. The list here is
 * confirmation and undo.
 */
export default function MyAvailabilityScreen() {
    const access = useSchoolAccess('action:manage_own_availability');
    const schoolUuid = access.schoolUuid;
    const queryClient = useQueryClient();
    const [draft, setDraft] = useState<ExceptionDraft>(EMPTY_DRAFT);
    const [error, setError] = useState<string | null>(null);

    const availability = useQuery({
        queryKey: ['my-availability', schoolUuid],
        queryFn: () => fetchMyAvailability(schoolUuid as string),
        enabled: !!schoolUuid,
    });
    useAuthErrorSignOut(availability.error);

    const refresh = () => {
        void queryClient.invalidateQueries({
            queryKey: ['my-availability', schoolUuid],
        });
        // The week agenda paints these blocks.
        void queryClient.invalidateQueries({ queryKey: ['school-calendar'] });
    };

    // Not the same thing as `refresh` above, which a mutation runs on success.
    // `refetch` ignores a query's `enabled`, and the gesture sits on the
    // Screen, which wraps SchoolGate rather than living inside it: on the
    // gate's refusal a pull would call the endpoint with "undefined" in the
    // path.
    const pullToRefresh = schoolUuid ? () => availability.refetch() : undefined;

    const create = useMutation({
        mutationFn: () =>
            createAvailabilityException(schoolUuid as string, toPayload(draft)),
        onSuccess: () => {
            setError(null);
            setDraft(EMPTY_DRAFT);
            refresh();
        },
        onError: (cause) =>
            setError(
                apiErrorMessage(cause, {
                    fallback:
                        'Nie udało się zapisać zmiany w dostępności. Spróbuj ponownie.',
                }),
            ),
    });

    const remove = useMutation({
        mutationFn: (uuid: string) =>
            deleteAvailabilityException(schoolUuid as string, uuid),
        onSuccess: refresh,
        onError: (cause) =>
            setError(
                apiErrorMessage(cause, {
                    fallback:
                        'Nie udało się usunąć wpisu z dostępności. Spróbuj ponownie.',
                }),
            ),
    });

    const submit = () => {
        const problem = validateDraft(draft);
        if (problem) {
            setError(problem);
            return;
        }
        create.mutate();
    };

    const today = toISODate(new Date());
    const groups = availability.data
        ? splitByDate(availability.data.dateExceptions, today)
        : { upcoming: [], past: [] };
    const busy = create.isPending || remove.isPending;
    // `splitByDate` sorts ascending, so the first upcoming entry is the next
    // one to happen: the fact the header exists to carry.
    const next = groups.upcoming.length > 0 ? groups.upcoming[0] : null;

    return (
        <KeyboardAvoiding className="flex-1">
            <Screen
                scroll
                edges={['bottom']}
                className="pb-6"
                onRefresh={pullToRefresh}
            >
                <Stack.Screen options={{ title: 'Moja dostępność' }} />

                <SchoolGate
                    access={access}
                    deniedDescription="Nie masz uprawnień do zmiany własnej dostępności."
                >
                    {/*
                     * No plate: the object here is one person's own week, and a
                     * week has no letter that stands for anything. What the
                     * plate would have been decoration for, the stats say as
                     * facts instead.
                     */}
                    <ScreenHeader
                        eyebrow={access.activeSchool?.schoolName}
                        title={describeUpcoming(
                            availability.data ? groups.upcoming.length : null,
                        )}
                        stats={
                            next
                                ? [
                                      {
                                          label: 'Najbliższy',
                                          value: formatDate(next.date),
                                      },
                                      {
                                          label: 'Godziny',
                                          value: `${next.from}-${next.to}`,
                                      },
                                      {
                                          label: 'Rodzaj',
                                          value: kindLabel(next.isAvailable),
                                      },
                                  ]
                                : []
                        }
                    />

                    <View className="px-5 pt-5">
                        <Card className="gap-4">
                            <Heading className="text-section">
                                Nowy wyjątek
                            </Heading>

                            {/* One question, one control, one visible label:
                                two chips side by side said nothing about being
                                a single choice, and the chip row shrank the
                                longer
                                label so the two words rendered at different
                                sizes. */}
                            <Field label="Rodzaj wpisu">
                                <SegmentedControl
                                    options={KIND_OPTIONS}
                                    value={draft.isAvailable ? 'extra' : 'off'}
                                    disabled={busy}
                                    onChange={(kind) =>
                                        setDraft((current) => ({
                                            ...current,
                                            isAvailable: kind === 'extra',
                                        }))
                                    }
                                />
                            </Field>

                            <DateTimeField
                                label="Data"
                                mode="date"
                                value={draft.date}
                                disabled={busy}
                                onChange={(date) =>
                                    setDraft((current) => ({
                                        ...current,
                                        date,
                                    }))
                                }
                            />

                            <View className="flex-row gap-3">
                                <View className="flex-1">
                                    <DateTimeField
                                        label="Od"
                                        mode="time"
                                        value={draft.from}
                                        disabled={busy}
                                        onChange={(from) =>
                                            setDraft((current) => ({
                                                ...current,
                                                from,
                                            }))
                                        }
                                    />
                                </View>
                                <View className="flex-1">
                                    <DateTimeField
                                        label="Do"
                                        mode="time"
                                        value={draft.to}
                                        disabled={busy}
                                        onChange={(to) =>
                                            setDraft((current) => ({
                                                ...current,
                                                to,
                                            }))
                                        }
                                    />
                                </View>
                            </View>

                            <Field label="Powód (opcjonalnie)">
                                <Input
                                    value={draft.note}
                                    onChangeText={(note) =>
                                        setDraft((current) => ({
                                            ...current,
                                            note,
                                        }))
                                    }
                                    maxLength={255}
                                    placeholder="Np. wizyta u lekarza"
                                    editable={!busy}
                                />
                            </Field>

                            {error ? (
                                <Text
                                    className="text-dense text-destructive"
                                    accessibilityRole="alert"
                                >
                                    {error}
                                </Text>
                            ) : null}

                            <Button loading={create.isPending} onPress={submit}>
                                Zapisz wpis
                            </Button>
                        </Card>
                    </View>

                    {/*
                     * Availability says when the instructor can work; slots are
                     * the concrete openings a learner can book. Different
                     * questions, adjacent screens, so this leaves the form
                     * card: it used to sit directly under "Zapisz wpis" at the
                     * same width and shape, two full-width buttons where one
                     * saves and the other walks away.
                     */}
                    <Group title="Terminy dla kursantów">
                        <NavRow
                            icon={CalendarPlus}
                            label="Wystaw wolne terminy"
                            description="Okienka, które kursant może sam zarezerwować"
                            onPress={() => router.push('/szkola/sloty')}
                            last
                        />
                    </Group>

                    <View className="pt-2">
                        <QueryState
                            skeleton="list"
                            loadingLabel="Wczytuję wyjątki w grafiku"
                            isLoading={availability.isLoading}
                            isError={!!availability.error}
                            onRetry={availability.refetch}
                            errorText="Nie udało się wczytać dostępności."
                        >
                            {groups.upcoming.length === 0 ? (
                                // One quiet line, not a screen-sized empty
                                // state for a subsection. The header above
                                // already states the fact; this says what to do
                                // about it.
                                <Text className="px-5 pt-5 text-dense text-muted-foreground">
                                    Nic nie odbiega od Twojego zwykłego
                                    tygodnia. Dodaj wpis wyżej, gdy któryś dzień
                                    ma wyglądać inaczej.
                                </Text>
                            ) : (
                                <Group
                                    title={`Nadchodzące (${groups.upcoming.length})`}
                                >
                                    {groups.upcoming.map((exception, index) => (
                                        <ExceptionRow
                                            key={exception.uuid}
                                            exception={exception}
                                            busy={busy}
                                            last={
                                                index ===
                                                groups.upcoming.length - 1
                                            }
                                            onRemove={() =>
                                                remove.mutate(exception.uuid)
                                            }
                                        />
                                    ))}
                                </Group>
                            )}

                            {/* Kept rather than hidden: an instructor working
                                out why a Tuesday had no lessons needs to see
                                the day off they booked. Past entries cannot be
                                removed, so they carry no trailing glyph and are
                                not pressable, which is the whole difference in
                                shape between the two sections. */}
                            {groups.past.length > 0 && (
                                <Group
                                    title={`Minione (${groups.past.length})`}
                                >
                                    {groups.past.map((exception, index) => (
                                        <ExceptionRow
                                            key={exception.uuid}
                                            exception={exception}
                                            last={
                                                index === groups.past.length - 1
                                            }
                                        />
                                    ))}
                                </Group>
                            )}
                        </QueryState>
                    </View>
                </SchoolGate>
            </Screen>
        </KeyboardAvoiding>
    );
}

/** The headline: what is coming, before anybody scrolls to the list. */
function describeUpcoming(count: number | null): string {
    if (count === null) return 'Wyjątki w grafiku';
    // A sentence rather than a zero, and one with no gendered form in it.
    if (count === 0) return 'Pracujesz jak zwykle';

    const noun = plural(count, 'wyjątek', 'wyjątki', 'wyjątków');
    return `${count} ${noun} w grafiku`;
}

function kindLabel(isAvailable: boolean): string {
    return isAvailable ? KIND_EXTRA : KIND_UNAVAILABLE;
}

function confirmRemove(
    exception: AvailabilityException,
    onConfirm: () => void,
) {
    Alert.alert(
        'Usunąć wpis?',
        exception.isAvailable
            ? 'Ten dodatkowy termin zniknie z grafiku. Jeśli ktoś zdążył się na niego umówić, jazda zostaje, usuwasz tylko wolne okienko.'
            : 'Ten dzień wróci do Twojej zwykłej dostępności i znowu będzie można się na niego umawiać.',
        [
            { text: 'Wróć', style: 'cancel' },
            { text: 'Usuwam', style: 'destructive', onPress: onConfirm },
        ],
    );
}

/**
 * One override, as a row.
 *
 * It was a card carrying a badge and its own outline "Usuń" button, so a
 * fortnight of days off was a stack of identical cards with the chrome
 * multiplied by the item count, and `variant="destructive"` painted the
 * ordinary state red on every one of them. A planned day off is not an error,
 * and once every row is red the genuinely exceptional entry cannot be found.
 *
 * So the ordinary sign is left unmarked and says what it is in words, and the
 * rare one, extra hours offered outside the usual week, gets the marker stripe
 * and the accent on the same word. Colour never carries it alone: remove the
 * stripe and the row still reads "Dodatkowy termin".
 *
 * Removal is the row's only verb (there is no detail screen and no edit
 * endpoint), so the whole band is the target and the trash glyph names what
 * tapping it starts. The confirmation is unchanged and still says what a
 * booked lesson does when the slot under it disappears.
 */
function ExceptionRow({
    exception,
    last,
    busy = false,
    onRemove,
}: {
    exception: AvailabilityException;
    last: boolean;
    busy?: boolean;
    /** Omitted for a past entry, which the backend will not delete anyway. */
    onRemove?: () => void;
}) {
    const colors = useThemeColors();
    const extra = exception.isAvailable;
    const day = formatDayHeader(exception.date);
    // Said once, in full, and as words rather than as a range punctuated by a
    // dash a screen reader would swallow.
    const spoken = [
        day,
        kindLabel(extra),
        `od ${exception.from} do ${exception.to}`,
        exception.note,
    ]
        .filter(Boolean)
        .join('. ');

    const content = (
        <>
            {/* No stripe. The marker token belongs to one Card per view, the one
                that names the object of the screen (DESIGN.md §5 point 2), and
                a list of exceptions would have spent it ten times over. The kind
                is a word, and the word is the signal. */}
            <View className="flex-1 gap-0.5">
                <Text weight="bold" className="text-dense">
                    {day}
                </Text>
                <Text
                    className={cn(
                        'text-caption',
                        extra ? 'text-info' : 'text-muted-foreground',
                    )}
                >
                    {kindLabel(extra)}
                </Text>
                {exception.note ? (
                    <Text className="text-caption text-muted-foreground">
                        {exception.note}
                    </Text>
                ) : null}
            </View>
            <Text
                className="text-dense"
                // Hours are scanned down a column, not read (DESIGN.md §5).
                style={{ fontVariant: ['tabular-nums'] }}
            >
                {`${exception.from}-${exception.to}`}
            </Text>
            {onRemove && (
                <Trash2 size={18} color={colors['muted-foreground']} />
            )}
        </>
    );

    const rowClassName = cn(
        'min-h-[44px] flex-row items-center gap-3 px-5 py-3',
        // `Group` draws the closing rule, so the last row must not draw a
        // second one on top of it.
        !last && 'border-b border-border',
    );

    if (!onRemove) {
        return (
            <View
                accessible
                accessibilityLabel={spoken}
                className={rowClassName}
            >
                {content}
            </View>
        );
    }

    return (
        <Pressable
            accessible
            accessibilityRole="button"
            accessibilityLabel={spoken}
            accessibilityHint="Usuwa ten wyjątek z grafiku"
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={() => confirmRemove(exception, onRemove)}
            className={cn(rowClassName, 'active:bg-muted')}
        >
            {content}
        </Pressable>
    );
}
