import { useState } from 'react';
import { Alert, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarOff } from 'lucide-react-native';

import {
    Button,
    Card,
    EmptyState,
    Field,
    Input,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { SlotDaySection } from '@/features/booking/SlotDaySection';
import {
    fetchBookableSlots,
    reserveLesson,
    type BookableSlot,
} from '@/features/booking/api';
import {
    bookingErrorMessage,
    bookingWindow,
    formatBookableHours,
    formatWindow,
    getBookingEmptyReason,
} from '@/features/booking/bookingState';
import { rescheduleLesson } from '@/features/courses/lessonActions';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// The instructor materialises slots of a fixed length, so the learner picks a
// time, not a duration. 90 minutes is the backend's own default and the common
// lesson; a duration picker would ask the learner to guess what the school
// actually prepared.
const DURATION_MINUTES = 90;

/**
 * Booking: the free times the assigned instructor actually prepared.
 *
 * The window is the next thirty days, not a month grid. Booking is asked as
 * "when is the soonest", never "what about July", and a month view would open
 * on days that already happened.
 *
 * The client never sends a time of its own. It sends the slot uuid; the server
 * resolves instructor, vehicle and hours from it under a row lock, so two
 * learners racing for the same opening cannot both win - and the one who loses
 * is told, rather than ending up with a lesson that does not exist.
 */
export default function CourseBookingScreen() {
    // `przeloz` carries the lesson being moved. Same slot list, same locking,
    // one different call - a second screen would duplicate all of it to change
    // which endpoint the tap hits.
    const { uuid, przeloz } = useLocalSearchParams<{
        uuid: string;
        przeloz?: string;
    }>();
    const isReschedule = Boolean(przeloz);
    const queryClient = useQueryClient();
    const [error, setError] = useState<string | null>(null);
    const [offset, setOffset] = useState(0);
    const [meetingPoint, setMeetingPoint] = useState('');
    const window = bookingWindow(new Date(), offset);

    const slots = useQuery({
        queryKey: ['course-slots', uuid, window.dateFrom],
        queryFn: () =>
            fetchBookableSlots(uuid, {
                ...window,
                durationMinutes: DURATION_MINUTES,
            }),
        enabled: Boolean(uuid),
    });
    useAuthErrorSignOut(slots.error);

    const reserve = useMutation({
        mutationFn: (slot: BookableSlot) =>
            przeloz
                ? rescheduleLesson(uuid, przeloz, slot.bookableSlotUuid)
                : reserveLesson(
                      uuid,
                      slot.bookableSlotUuid,
                      meetingPoint.trim(),
                  ),
        onSuccess: () => {
            setError(null);
            // The lesson list, the course card and the home feed all just
            // learned something none of them can find out on its own.
            void queryClient.invalidateQueries({ queryKey: ['my-course'] });
            void queryClient.invalidateQueries({ queryKey: ['my-courses'] });
            void queryClient.invalidateQueries({ queryKey: ['course-slots'] });
            router.back();
        },
        onError: (cause) => {
            setError(bookingErrorMessage(cause));
            // Somebody probably took the slot; refetch so the list stops
            // offering it.
            void slots.refetch();
        },
    });

    const confirm = (slot: BookableSlot) => {
        Alert.alert(
            isReschedule
                ? 'Przenieść jazdę na ten termin?'
                : 'Zarezerwować ten termin?',
            isReschedule
                ? `${slot.startTime}–${slot.endTime}, ${slot.vehicleName}. Poprzedni termin zwolni się dla innych kursantów.`
                : `${slot.startTime}–${slot.endTime}, ${slot.vehicleName}.${
                      meetingPoint.trim()
                          ? ` Zbiórka: ${meetingPoint.trim()}.`
                          : ''
                  } Godziny praktyki zostaną zarezerwowane od razu.`,
            [
                { text: 'Anuluj', style: 'cancel' },
                {
                    text: isReschedule ? 'Przenoszę' : 'Rezerwuję',
                    onPress: () => reserve.mutate(slot),
                },
            ],
        );
    };

    const emptyReason = slots.data ? getBookingEmptyReason(slots.data) : null;

    return (
        <Screen scroll edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen
                options={{
                    headerShown: true,
                    title: isReschedule ? 'Przełóż jazdę' : 'Umów jazdę',
                }}
            />

            {slots.data ? (
                <Card className="gap-3">
                    <View className="gap-1">
                        <Text weight="bold">
                            {`Wolne terminy ${formatWindow(window)}`}
                        </Text>
                        <Text className="text-sm text-muted-foreground">
                            {`Do wykorzystania ${formatBookableHours(
                                slots.data.bookablePracticeUnits,
                            )} praktyki`}
                        </Text>
                    </View>

                    {/* The endpoint caps a request at 31 days, so reaching
                        further means asking again - not asking for more. */}
                    <View className="flex-row gap-2">
                        {offset > 0 ? (
                            <Button
                                variant="outline"
                                size="sm"
                                className="flex-1"
                                onPress={() =>
                                    setOffset((current) => current - 1)
                                }
                            >
                                Wcześniej
                            </Button>
                        ) : null}
                        <Button
                            variant="outline"
                            size="sm"
                            className="flex-1"
                            onPress={() => setOffset((current) => current + 1)}
                        >
                            Kolejne 30 dni
                        </Button>
                    </View>

                    {/* Optional, and it says so: the school has a default
                        meeting point, and an empty field must not read as a
                        question the learner failed to answer. */}
                    <Field label="Miejsce zbiórki (opcjonalnie)">
                        <Input
                            value={meetingPoint}
                            onChangeText={setMeetingPoint}
                            maxLength={255}
                            placeholder="Np. parking przy WORD"
                            editable={!reserve.isPending}
                        />
                    </Field>
                </Card>
            ) : null}

            {error ? (
                <Text
                    className="text-sm text-destructive"
                    accessibilityRole="alert"
                >
                    {error}
                </Text>
            ) : null}

            <QueryState
                isLoading={slots.isLoading}
                isError={!!slots.error}
                onRetry={slots.refetch}
                errorText="Nie udało się wczytać wolnych terminów."
            >
                {emptyReason === 'not-enough-hours' ? (
                    <EmptyState
                        icon={CalendarOff}
                        title="Za mało godzin w kursie"
                        description="Na jazdę tej długości nie zostało Ci już wystarczająco godzin praktyki. Skontaktuj się ze szkołą."
                    />
                ) : emptyReason === 'no-slots' ? (
                    <EmptyState
                        icon={CalendarOff}
                        title="Brak wolnych terminów"
                        description="Twój instruktor nie wystawił na najbliższe 30 dni żadnego wolnego terminu. Napisz do szkoły, żeby ustalić jazdę."
                    />
                ) : (
                    <View className="gap-5">
                        {slots.data?.days.map((day) => (
                            <SlotDaySection
                                key={day.date}
                                day={day}
                                onPick={confirm}
                                disabled={reserve.isPending}
                            />
                        ))}
                    </View>
                )}
            </QueryState>
        </Screen>
    );
}
