import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarPlus } from 'lucide-react-native';

import {
    Button,
    DateTimeField,
    EmptyState,
    Field,
    Group,
    QueryState,
    Screen,
    ScreenHeader,
    SegmentedControl,
    Text,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import {
    commitSlots,
    previewSlots,
    type ProposedDay,
} from '@/features/slots/api';
import {
    selectAll,
    slotKey,
    toCommitPayload,
    toggle,
    validateSelection,
} from '@/features/slots/selection';
import { apiErrorMessage } from '@/lib/api/errorMessage';
import { cn } from '@/lib/cn';
import { formatDate, formatDayHeader, toISODate } from '@/lib/date';
import { plural } from '@/lib/plural';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// The three lengths a lesson is booked in. The values are strings because a
// segmented control chooses between labels; the request and the cache key still
// speak in minutes, so nothing downstream learns that a control was involved.
const DURATION_OPTIONS = [
    { value: '60', label: '60 min' },
    { value: '90', label: '90 min' },
    { value: '120', label: '120 min' },
] as const;

type DurationOption = (typeof DURATION_OPTIONS)[number]['value'];

// A week is the horizon an instructor actually plans on a phone. The endpoint
// takes up to 31 days, but reviewing a month of chips on a small screen is the
// desk workflow this deliberately is not.
const DEFAULT_RANGE_DAYS = 6;

// The backend proposes what fits the instructor's availability, everything arrives
// already selected, and the instructor taps off the few they do not want. Somebody
// between lessons has time for not-that-one, not for building a week.
export default function SchoolSlotsScreen() {
    const access = useSchoolAccess('action:manage_own_availability');
    const schoolUuid = access.schoolUuid;
    const queryClient = useQueryClient();

    const [dateFrom, setDateFrom] = useState(() => toISODate(new Date()));
    const [dateTo, setDateTo] = useState(() => {
        const end = new Date();
        end.setDate(end.getDate() + DEFAULT_RANGE_DAYS);
        return toISODate(end);
    });
    const [duration, setDuration] = useState<DurationOption>('90');
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [error, setError] = useState<string | null>(null);

    const durationMinutes = Number(duration);

    const preview = useQuery({
        queryKey: keys.slots.preview(
            schoolUuid,
            dateFrom,
            dateTo,
            durationMinutes,
        ),
        queryFn: () =>
            previewSlots(schoolUuid as string, {
                dateFrom,
                dateTo,
                preferredDurationMinutes: durationMinutes,
                // Replacing existing free slots is a destructive default, so it
                // stays off: a phone flow must not quietly delete a slot
                // somebody is about to book.
                replaceExistingFreeSlots: false,
            }),
        enabled: !!schoolUuid,
    });
    useAuthErrorSignOut(preview.error);

    // A fresh preview is a fresh proposal: keeping the old ticks would publish slots
    // the instructor never saw. Adjusted during render, because an effect would
    // first commit the previous proposal's ticks against the new days.
    const days = preview.data?.days;
    const [renderedDays, setRenderedDays] = useState(days);
    if (days !== renderedDays) {
        setRenderedDays(days);
        setSelected(days ? selectAll(days) : new Set());
        setError(null);
    }

    const commit = useMutation({
        mutationFn: () =>
            commitSlots(
                schoolUuid as string,
                toCommitPayload(days ?? [], selected),
                preview.data?.existingSlotUuidsToDelete ?? [],
            ),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: keys.schoolCalendar.all,
            });
            void queryClient.invalidateQueries({ queryKey: keys.slots.all });
            router.back();
        },
        onError: (cause) =>
            setError(
                apiErrorMessage(cause, {
                    fallback:
                        'Nie udało się opublikować terminów. Spróbuj ponownie.',
                }),
            ),
    });

    const publish = () => {
        const problem = validateSelection(selected.size);
        if (problem) {
            setError(problem);
            return;
        }
        Alert.alert(
            'Opublikować terminy?',
            describePublication(selected.size),
            [
                { text: 'Wróć', style: 'cancel' },
                { text: 'Publikuję', onPress: () => commit.mutate() },
            ],
        );
    };

    const proposals = days ?? [];
    const hasProposals = proposals.some((day) => day.slots.length > 0);
    // Days that carry a tick, not days the endpoint returned. A denominator over
    // every returned day would read three of seven for a week whose other four days
    // were never available, which looks like four days the instructor missed.
    const daysWithChoice = proposals.filter((day) =>
        day.slots.some((slot) =>
            selected.has(slotKey(day.date, slot.startTime)),
        ),
    ).length;
    const first = firstChosen(proposals, selected);
    // Both numbers describe exactly what publishing would write and both move with
    // every tap, so the header can never name a day or an hour no longer ticked.
    const stats = first
        ? [
              { label: 'Dni', value: String(daysWithChoice) },
              {
                  label: 'Pierwszy termin',
                  value: `${formatDate(first.date)}, ${first.startTime}`,
              },
          ]
        : [];

    return (
        <Screen
            scroll
            edges={['bottom']}
            className="pb-6"
            onRefresh={preview.refetch}
        >
            <Stack.Screen options={{ title: 'Wystaw terminy' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do wystawiania własnych terminów."
            >
                {/* No plate: the object of this screen is a batch of openings,
                    and a batch has no letter that stands for anything. */}
                <ScreenHeader
                    eyebrow={access.activeSchool?.schoolName}
                    title={describeSelection(
                        hasProposals ? selected.size : null,
                    )}
                    stats={stats}
                />

                <Group title="Zakres i długość">
                    <View className="gap-4 p-5">
                        <View className="flex-row gap-3">
                            <View className="flex-1">
                                <DateTimeField
                                    label="Od"
                                    mode="date"
                                    value={dateFrom}
                                    disabled={commit.isPending}
                                    onChange={setDateFrom}
                                />
                            </View>
                            <View className="flex-1">
                                <DateTimeField
                                    label="Do"
                                    mode="date"
                                    value={dateTo}
                                    disabled={commit.isPending}
                                    onChange={setDateTo}
                                />
                            </View>
                        </View>

                        {/* One question with one answer, instead of three
                            buttons of which one happened to be filled in. */}
                        <Field label="Długość jazdy">
                            <SegmentedControl
                                options={DURATION_OPTIONS}
                                value={duration}
                                disabled={commit.isPending}
                                onChange={setDuration}
                            />
                        </Field>
                    </View>
                </Group>

                {/* The horizontal padding sits here rather than on `Screen`, so
                    the states `QueryState` owns (the skeleton, the failure and
                    its retry button) keep the screen's margin instead of
                    running to the edge. */}
                <View className="gap-4 px-5 pt-5">
                    {/* Unconditional, as before the rebuild. Nothing sets it
                        outside the publish path today, but an error that can
                        only be seen inside one branch is a message waiting to
                        be lost. */}
                    {error && (
                        <Text
                            className="text-dense text-destructive"
                            accessibilityRole="alert"
                        >
                            {error}
                        </Text>
                    )}

                    <QueryState
                        skeleton="list"
                        loadingLabel="Wczytuję propozycje terminów"
                        isLoading={preview.isLoading}
                        isError={!!preview.error}
                        onRetry={preview.refetch}
                        errorText="Nie udało się przygotować propozycji terminów."
                    >
                        {hasProposals ? (
                            <View className="gap-5">
                                {/* Phrased so it stays true after the first
                                    tap. "Wszystko jest już zaznaczone" is only
                                    the opening state, and untapping is the whole
                                    interaction: that sentence would be false
                                    from the first tap onward, directly above the
                                    grid where the tap happened. */}
                                <Text className="text-dense text-muted-foreground">
                                    Wystawimy zaznaczone godziny. Odznacz te,
                                    których nie chcesz.
                                </Text>

                                {proposals.map((day) => (
                                    <DaySection
                                        key={day.date}
                                        day={day}
                                        selected={selected}
                                        disabled={commit.isPending}
                                        onToggle={(key) =>
                                            setSelected((current) =>
                                                toggle(current, key),
                                            )
                                        }
                                    />
                                ))}

                                <Button
                                    loading={commit.isPending}
                                    onPress={publish}
                                >
                                    {describeAction(selected.size)}
                                </Button>
                            </View>
                        ) : (
                            <EmptyState
                                icon={CalendarPlus}
                                title="Brak wolnych godzin"
                                description="W tym zakresie nie ma godzin, w których mogłyby powstać wolne terminy. Sprawdź swoją dostępność albo wybierz inne dni."
                            />
                        )}
                    </QueryState>
                </View>
            </SchoolGate>
        </Screen>
    );
}

// Selected is the default state, so the pills read as what will be published. A day
// that proposed nothing shows the backend's own reason rather than disappearing:
// an instructor wondering why Thursday is missing needs the sentence.
function DaySection({
    day,
    selected,
    disabled,
    onToggle,
}: {
    day: ProposedDay;
    selected: Set<string>;
    disabled: boolean;
    onToggle: (key: string) => void;
}) {
    return (
        <View className="gap-2">
            <Text
                weight="bold"
                className="text-dense"
                style={{ fontVariant: ['tabular-nums'] }}
            >
                {formatDayHeader(day.date)}
            </Text>

            {day.slots.length === 0 ? (
                <Text className="text-dense text-muted-foreground">
                    {day.diagnostics.warnings[0]?.message ||
                        day.diagnostics.message ||
                        'Brak wolnych godzin w tym dniu.'}
                </Text>
            ) : (
                <View className="flex-row flex-wrap gap-2">
                    {day.slots.map((slot) => {
                        const key = slotKey(day.date, slot.startTime);
                        const isOn = selected.has(key);
                        return (
                            <Pressable
                                key={key}
                                accessibilityRole="checkbox"
                                accessibilityState={{
                                    checked: isOn,
                                    disabled,
                                }}
                                accessibilityLabel={`${slot.startTime} do ${slot.endTime}`}
                                disabled={disabled}
                                onPress={() => onToggle(key)}
                                // Hand-rolled for one reason: a chip shrinks its
                                // label to fit and offers no way through to
                                // `fontVariant`, which a grid of hours needs.
                                className={cn(
                                    'min-h-[44px] justify-center rounded-full border px-4',
                                    isOn
                                        ? 'border-primary bg-primary'
                                        : 'border-border active:bg-muted',
                                    disabled && 'opacity-40',
                                )}
                            >
                                <Text
                                    weight="bold"
                                    className={cn(
                                        'text-dense',
                                        isOn
                                            ? 'text-primary-foreground'
                                            : 'text-foreground',
                                    )}
                                    style={{ fontVariant: ['tabular-nums'] }}
                                >
                                    {slot.startTime}
                                </Text>
                            </Pressable>
                        );
                    })}
                </View>
            )}
        </View>
    );
}

/** The first opening still ticked, in the order the endpoint sent them. */
function firstChosen(
    days: readonly ProposedDay[],
    selected: Set<string>,
): { date: string; startTime: string } | null {
    for (const day of days) {
        for (const slot of day.slots) {
            if (selected.has(slotKey(day.date, slot.startTime))) {
                return { date: day.date, startTime: slot.startTime };
            }
        }
    }
    return null;
}

/** `null` before there is anything to count, so a zero is never read as a fact about the week. */
function describeSelection(count: number | null): string {
    if (count === null) return 'Wolne terminy';
    if (count === 0) return 'Nic nie jest zaznaczone';

    const noun = plural(
        count,
        'zaznaczony termin',
        'zaznaczone terminy',
        'zaznaczonych terminów',
    );
    return `${count} ${noun}`;
}

/** Nothing ticked is named rather than counted: the press is still worth making. */
function describeAction(count: number): string {
    if (count === 0) return 'Wystaw terminy';
    return `Wystaw ${count} ${plural(count, 'termin', 'terminy', 'terminów')}`;
}

/** Only ever called with at least one slot: an empty commit is refused before the dialog opens. */
function describePublication(count: number): string {
    const noun = plural(
        count,
        'wolny termin',
        'wolne terminy',
        'wolnych terminów',
    );
    const becomesVisible = plural(
        count,
        'stanie się widoczny',
        'staną się widoczne',
        'stanie się widocznych',
    );
    const them = count === 1 ? 'go' : 'je';
    return `${count} ${noun} ${becomesVisible} dla kursantów i będzie można ${them} od razu rezerwować.`;
}
