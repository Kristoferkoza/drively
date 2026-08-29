import { useState } from 'react';
import { Alert, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarPlus } from 'lucide-react-native';

import {
    Button,
    Card,
    DateTimeField,
    EmptyState,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { SlotDayPicker } from '@/features/slots/SlotDayPicker';
import { commitSlots, previewSlots } from '@/features/slots/api';
import {
    selectAll,
    toCommitPayload,
    toggle,
    validateSelection,
} from '@/features/slots/selection';
import { apiErrorMessage } from '@/lib/api/errorMessage';
import { toISODate } from '@/lib/date';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

const DURATIONS = [60, 90, 120];
// A week is the horizon an instructor actually plans on a phone. The endpoint
// takes up to 31 days, but reviewing a month of chips on a small screen is the
// desk workflow this deliberately is not.
const DEFAULT_RANGE_DAYS = 6;

/**
 * Publishing free slots from the phone.
 *
 * Not the panel's flow. There the instructor assembles a grid: preview, edit,
 * copy to the next day, delete rows. That is desk work on a large screen, and
 * copying it here one-for-one would be exactly the desktop-porting that
 * `drively-mobile-parity` forbids.
 *
 * Here the backend proposes what fits the instructor's availability, everything
 * arrives **already selected**, and the instructor taps off the few they do not
 * want. Somebody standing between lessons has time for "not that one", not for
 * building a week.
 */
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
    const [duration, setDuration] = useState(90);
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [error, setError] = useState<string | null>(null);

    const preview = useQuery({
        queryKey: ['slot-preview', schoolUuid, dateFrom, dateTo, duration],
        queryFn: () =>
            previewSlots(schoolUuid as string, {
                dateFrom,
                dateTo,
                preferredDurationMinutes: duration,
                // Replacing existing free slots is a destructive default, so it
                // stays off: a phone flow must not quietly delete a slot
                // somebody is about to book.
                replaceExistingFreeSlots: false,
            }),
        enabled: !!schoolUuid,
    });
    useAuthErrorSignOut(preview.error);

    // A fresh preview is a fresh proposal: keeping the old ticks would publish
    // slots the instructor never saw.
    //
    // Adjusted during render rather than in an effect. The ticks are derived
    // from the preview, and an effect would first commit a render showing the
    // previous proposal's ticks against the new days, then correct it. React
    // re-runs this component immediately without committing the in-between
    // state (https://react.dev/learn/you-might-not-need-an-effect).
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
                queryKey: ['school-calendar'],
            });
            void queryClient.invalidateQueries({ queryKey: ['slot-preview'] });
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
            `${selected.size} wolnych terminów stanie się widocznych dla kursantów i będzie można je od razu rezerwować.`,
            [
                { text: 'Wróć', style: 'cancel' },
                { text: 'Publikuję', onPress: () => commit.mutate() },
            ],
        );
    };

    return (
        <Screen scroll edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ title: 'Wystaw terminy' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do wystawiania własnych terminów."
            >
                <View className="gap-4">
                    <Card className="gap-3">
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

                        <View className="gap-1.5">
                            <Text
                                weight="bold"
                                className="text-dense text-muted-foreground"
                            >
                                Długość jazdy
                            </Text>
                            <View className="flex-row gap-2">
                                {DURATIONS.map((minutes) => (
                                    <Button
                                        key={minutes}
                                        size="sm"
                                        className="flex-1"
                                        variant={
                                            minutes === duration
                                                ? 'primary'
                                                : 'outline'
                                        }
                                        disabled={commit.isPending}
                                        onPress={() => setDuration(minutes)}
                                    >
                                        {`${minutes} min`}
                                    </Button>
                                ))}
                            </View>
                        </View>
                    </Card>

                    {error && (
                        <Text
                            className="text-dense text-destructive"
                            accessibilityRole="alert"
                        >
                            {error}
                        </Text>
                    )}

                    <QueryState
                        isLoading={preview.isLoading}
                        isError={!!preview.error}
                        onRetry={preview.refetch}
                        errorText="Nie udało się przygotować propozycji terminów."
                    >
                        {days && days.some((day) => day.slots.length > 0) ? (
                            <View className="gap-5">
                                <Text className="text-dense text-muted-foreground">
                                    {`Zaznaczone terminy zostaną wystawione. Odznacz te, których nie chcesz. Wybrano ${selected.size}.`}
                                </Text>

                                {days.map((day) => (
                                    <SlotDayPicker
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
                                    {`Wystaw ${selected.size} terminów`}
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
