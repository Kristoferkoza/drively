import { useState } from 'react';
import { View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarPlus } from 'lucide-react-native';

import {
    Button,
    Card,
    DateTimeField,
    Field,
    FormError,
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
    mapRows,
} from '@/components/ui';
import {
    ExceptionRow,
    KIND_EXTRA,
    KIND_UNAVAILABLE,
    kindLabel,
} from '@/features/availability/ExceptionRow';
import { RemoveExceptionSheet } from '@/features/availability/RemoveExceptionSheet';
import {
    createAvailabilityException,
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
import { formatDate, toISODate } from '@/lib/date';
import { hasCapability } from '@/lib/permissions/capabilities';
import { plural } from '@/lib/plural';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { schoolRoutes } from '@/lib/routes';

const EMPTY_DRAFT: ExceptionDraft = {
    date: '',
    from: '08:00',
    to: '16:00',
    isAvailable: false,
    note: '',
};

const KIND_OPTIONS = [
    { value: 'off', label: KIND_UNAVAILABLE },
    { value: 'extra', label: KIND_EXTRA },
] as const;

/** The form comes before the list, because this screen is where an override is written. */
export default function MyAvailabilityScreen() {
    const access = useSchoolAccess('action:manage_own_availability');
    const schoolUuid = access.schoolUuid;
    const queryClient = useQueryClient();
    const [draft, setDraft] = useState<ExceptionDraft>(EMPTY_DRAFT);
    const [error, setError] = useState<string | null>(null);
    const [removing, setRemoving] = useState<AvailabilityException | null>(
        null,
    );

    const availability = useQuery({
        queryKey: keys.availability.mine(schoolUuid),
        queryFn: () => fetchMyAvailability(schoolUuid as string),
        enabled: !!schoolUuid,
    });
    useAuthErrorSignOut(availability.error);

    const refresh = () => {
        void queryClient.invalidateQueries({
            queryKey: keys.availability.mine(schoolUuid),
        });
        // The week agenda paints these blocks.
        void queryClient.invalidateQueries({
            queryKey: keys.schoolCalendar.all,
        });
    };

    // Not the same as `refresh` above, which a mutation runs on success. `refetch`
    // ignores a query's `enabled` and this gesture sits on the Screen, so it is
    // wired only once there is a school to ask about.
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

    const submit = () => {
        const problem = validateDraft(draft);
        if (problem) {
            setError(problem);
            return;
        }
        create.mutate();
    };

    const today = toISODate(new Date());
    const { upcoming, past } = availability.data
        ? splitByDate(availability.data.dateExceptions, today)
        : { upcoming: [], past: [] };
    const busy = create.isPending;
    // `splitByDate` sorts ascending, so the first upcoming entry is the next
    // one to happen: the fact the header exists to carry.
    const next = upcoming.length > 0 ? upcoming[0] : null;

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
                    {/* No plate: one person's week has no letter that stands for anything;
                        the stats say as facts what the plate would decorate. */}
                    <ScreenHeader
                        eyebrow={access.activeSchool?.schoolName}
                        title={describeUpcoming(
                            availability.data ? upcoming.length : null,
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

                            {/* One question, one control, one label: two chips
                                did not read as a single choice, and the chip row
                                shrank the longer label. */}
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

                            {error ? <FormError>{error}</FormError> : null}

                            <Button loading={create.isPending} onPress={submit}>
                                Zapisz wpis
                            </Button>
                        </Card>
                    </View>

                    {/* Availability says when the instructor can work, slots are what a learner books:
                        adjacent screens, so this sits outside the form card instead of beside "Zapisz wpis". */}
                    <Group title="Terminy dla kursantów">
                        <NavRow
                            icon={CalendarPlus}
                            label="Wystaw wolne terminy"
                            description="Okienka, które kursant może sam zarezerwować"
                            onPress={() =>
                                router.push(schoolRoutes.slots.format())
                            }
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
                            {upcoming.length === 0 ? (
                                // One quiet line, not a screen-sized empty state
                                // for a subsection: the header already states the
                                // fact, this says what to do about it.
                                <Text className="px-5 pt-5 text-dense text-muted-foreground">
                                    Nic nie odbiega od Twojego zwykłego
                                    tygodnia. Dodaj wpis wyżej, gdy któryś dzień
                                    ma wyglądać inaczej.
                                </Text>
                            ) : (
                                <Group
                                    title={`Nadchodzące (${upcoming.length})`}
                                >
                                    {mapRows(upcoming, (item, { last }) => (
                                        <ExceptionRow
                                            key={item.uuid}
                                            exception={item}
                                            busy={busy}
                                            last={last}
                                            onRemove={() => setRemoving(item)}
                                        />
                                    ))}
                                </Group>
                            )}

                            {/* Kept: an instructor asking why a Tuesday
                                had no lessons needs the day off they booked.
                                Past entries cannot be removed, so they are not pressable. */}
                            {past.length > 0 && (
                                <Group title={`Minione (${past.length})`}>
                                    {mapRows(past, (item, { last }) => (
                                        <ExceptionRow
                                            key={item.uuid}
                                            exception={item}
                                            last={last}
                                        />
                                    ))}
                                </Group>
                            )}
                        </QueryState>
                    </View>

                    {removing && schoolUuid ? (
                        <RemoveExceptionSheet
                            schoolUuid={schoolUuid}
                            exception={removing}
                            exceptions={availability.data?.dateExceptions ?? []}
                            canManageLessons={
                                !!access.activeSchool &&
                                hasCapability(
                                    access.activeSchool.capabilities,
                                    'lessons:manage',
                                )
                            }
                            onClose={() => setRemoving(null)}
                            onRemoved={() => {
                                setRemoving(null);
                                refresh();
                            }}
                        />
                    ) : null}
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
