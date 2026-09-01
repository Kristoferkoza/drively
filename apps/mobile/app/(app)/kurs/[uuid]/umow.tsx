import { useMemo, useState } from 'react';
import {
    Alert,
    Pressable,
    ScrollView,
    SectionList,
    View,
    type TextStyle,
} from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarOff } from 'lucide-react-native';

import {
    Button,
    EmptyState,
    Field,
    Input,
    Label,
    QueryState,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import {
    fetchBookableSlots,
    reserveLesson,
    type BookableSlot,
    type BookableSlotDay,
} from '@/features/booking/api';
import {
    bookingErrorMessage,
    bookingWindow,
    firstBookableSlot,
    formatBookableHours,
    formatWindow,
    getBookingEmptyReason,
    shortDate,
} from '@/features/booking/bookingState';
import { rescheduleLesson } from '@/features/courses/lessonActions';
import { formatDayHeader } from '@/lib/date';
import { plural } from '@/lib/plural';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// Clock times, dates and counters are scanned down a column rather than read
// (DESIGN.md §5 point 4).
const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

// The instructor materialises slots of a fixed length, so the learner picks a
// time, not a duration. 90 minutes is the backend's own default and the common
// lesson; a duration picker would ask the learner to guess what the school
// actually prepared.
const DURATION_MINUTES = 90;

/** One day of openings, plus the count its sticky header states. */
type SlotSection = { title: string; count: number; data: BookableSlotDay[] };

/**
 * Booking: the free times the assigned instructor actually prepared.
 *
 * The window is the next thirty days, not a month grid. Booking is asked as
 * "when is the soonest", never "what about July", and a month view would open
 * on days that already happened. That question is also why the header states
 * the first free opening rather than the range it was found in: the range is
 * the context, the opening is the answer.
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
                ? `${slot.startTime}-${slot.endTime}, ${slot.vehicleName}. Poprzedni termin zwolni się dla innych kursantów.`
                : `${slot.startTime}-${slot.endTime}, ${slot.vehicleName}.${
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

    // One section per day that actually has openings, in the order the endpoint
    // sent them. A day the instructor left free of slots still arrives, with an
    // empty list, and a header over nothing reads as times that failed to load.
    const sections = useMemo<SlotSection[]>(
        () =>
            (slots.data?.days ?? [])
                .filter((day) => day.slots.length > 0)
                .map((day) => ({
                    title: formatDayHeader(day.date),
                    count: day.slots.length,
                    data: [day],
                })),
        [slots.data],
    );

    const emptyReason = slots.data ? getBookingEmptyReason(slots.data) : null;
    const soonest = slots.data ? firstBookableSlot(slots.data) : null;
    // The list renders only when there is a list. Loading, failure and both
    // empty reasons share the scroller below it, in that precedence.
    const showList = !slots.isLoading && !slots.error && sections.length > 0;

    // Nothing is claimed before the answer arrives: an empty plate over a
    // skeleton is honest, "brak" while the request is still in flight is not.
    // Both numbers are read straight off the payload, and the first opening is
    // the same one the top of the list shows, so the header cannot state a time
    // the reader will not find under it.
    const stats = slots.data
        ? [
              {
                  label: 'Pierwszy wolny',
                  value: soonest
                      ? `${shortDate(soonest.date)}, ${soonest.startTime}`
                      : 'brak',
              },
              {
                  label: 'Do wykorzystania',
                  value: formatBookableHours(slots.data.bookablePracticeUnits),
              },
          ]
        : [];

    // The way out of both empty states. Neither is something the learner can
    // fix from this screen, and an empty state with no next step is the dead
    // end this area's QA session keeps arriving at.
    const writeToSchool = (
        <Button
            variant="outline"
            size="sm"
            onPress={() => router.push(`/kurs/${uuid}/wiadomosci`)}
        >
            Napisz do szkoły
        </Button>
    );

    return (
        // The native stack header owns the top inset, so only guard the bottom.
        <Screen edges={['bottom']}>
            <Stack.Screen
                options={{
                    title: isReschedule ? 'Przełóż jazdę' : 'Umów jazdę',
                }}
            />

            {/* The window is context for the list, not its name: the screen
                asks "kiedy najbliżej", so the answer takes the stat and the
                thirty days it was found in take the eyebrow. */}
            <ScreenHeader
                eyebrow={formatWindow(window)}
                title="Wolne terminy"
                stats={stats}
            />

            {/* Stays out of the scroller: reaching further is the main move
                once a window disappoints, and a control that scrolls away asks
                the reader to go back up before every one of them. The endpoint
                caps a request at 31 days, so reaching further means asking
                again, not asking for more. */}
            {slots.data && (
                <View className="flex-row gap-2 px-5 pb-2 pt-4">
                    <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        // Disabled, not absent. A control that appears only
                        // after the first step moves the one beside it under
                        // the thumb that just pressed it, and the primitive's
                        // own disabled state says "not from here" where a
                        // missing button says nothing at all.
                        disabled={offset === 0}
                        onPress={() => setOffset((current) => current - 1)}
                    >
                        Wcześniej
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onPress={() => setOffset((current) => current + 1)}
                    >
                        Kolejne 30 dni
                    </Button>
                </View>
            )}

            {/* The reservation's own failure, in the sentence the server sent,
                inline and in words like every other screen here. A bar floating
                over the content would be a pattern this one screen invented,
                and it would sit on top of whatever the state under it offers
                instead. */}
            {error && (
                <Text
                    className="px-5 pb-2 text-dense text-destructive"
                    accessibilityRole="alert"
                >
                    {error}
                </Text>
            )}

            {showList ? (
                <SectionList
                    className="flex-1"
                    sections={sections}
                    keyExtractor={(day) => day.date}
                    // A slot is a time, so the control is the time and nothing
                    // else: a card per opening turns a day with eight of them
                    // into eight screens of scrolling. One item per day, and
                    // the times wrap inside it.
                    renderItem={({ item }) => (
                        <View className="flex-row flex-wrap gap-2 px-5">
                            {item.slots.map((slot) => (
                                <SlotTile
                                    key={slot.bookableSlotUuid}
                                    slot={slot}
                                    onPick={confirm}
                                    disabled={reserve.isPending}
                                />
                            ))}
                        </View>
                    )}
                    // Sticky keeps "which day is this" on screen while the
                    // thumb is halfway down a month of openings. The count is
                    // the number of tiles rendered under it and nothing else.
                    renderSectionHeader={({ section }) => (
                        <View className="flex-row items-baseline justify-between gap-3 bg-background px-5 pb-2 pt-6">
                            <Label style={TABULAR}>{section.title}</Label>
                            <Label style={TABULAR}>
                                {`${section.count} ${plural(
                                    section.count,
                                    'termin',
                                    'terminy',
                                    'terminów',
                                )}`}
                            </Label>
                        </View>
                    )}
                    stickySectionHeadersEnabled
                    // A tap on a time has to land while the meeting-point
                    // keyboard is still up, not merely dismiss it.
                    keyboardShouldPersistTaps="handled"
                    onRefresh={slots.refetch}
                    refreshing={slots.isRefetching}
                    contentContainerStyle={{ paddingBottom: 24 }}
                    ListHeaderComponent={
                        isReschedule ? null : (
                            // An element, never a component: a component prop
                            // remounts on every render and the input would lose
                            // its cursor after each keystroke.
                            //
                            // Only when booking. Reschedule posts the slot uuid
                            // alone (`rescheduleLesson`), so here the field
                            // would be a question whose answer goes nowhere.
                            <View className="px-5 pt-2">
                                {/* Optional, and it says so: the school has a
                                    default meeting point, and an empty field
                                    must not read as a question the learner
                                    failed to answer. */}
                                <Field label="Miejsce zbiórki (opcjonalnie)">
                                    <Input
                                        value={meetingPoint}
                                        onChangeText={setMeetingPoint}
                                        maxLength={255}
                                        placeholder="Np. parking przy WORD"
                                        editable={!reserve.isPending}
                                    />
                                </Field>
                            </View>
                        )
                    }
                />
            ) : (
                // The three states that are not a list still scroll, as they
                // did before this screen grew one. The tallest of them is an
                // empty state whose action sits under five lines of
                // description: on a 320 dp-class phone, or on any phone at a
                // raised system font scale, that button is the first thing to
                // fall off the bottom of a fixed-height branch.
                <ScrollView
                    className="flex-1"
                    contentContainerClassName="grow px-5 pb-6"
                    keyboardShouldPersistTaps="handled"
                >
                    <QueryState
                        skeleton="list"
                        loadingLabel="Wczytuję wolne terminy"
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
                                action={writeToSchool}
                            />
                        ) : (
                            <EmptyState
                                icon={CalendarOff}
                                title="Brak wolnych terminów"
                                description="Instruktor nie wystawił w tym oknie żadnego wolnego terminu. Sprawdź kolejne 30 dni albo napisz do szkoły, żeby ustalić jazdę."
                                action={writeToSchool}
                            />
                        )}
                    </QueryState>
                </ScrollView>
            )}
        </Screen>
    );
}

/**
 * One opening, as the time it is.
 *
 * The vehicle sits in the accessibility label rather than on the tile: it
 * matters when confirming, not when scanning for an hour that fits. The radius
 * is `md`, the step DESIGN.md §5 reserves for a control inside a surface; `lg`
 * belongs to the surface itself.
 */
function SlotTile({
    slot,
    onPick,
    disabled,
}: {
    slot: BookableSlot;
    onPick: (slot: BookableSlot) => void;
    disabled: boolean;
}) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${slot.startTime} do ${slot.endTime}, ${slot.vehicleName}`}
            accessibilityState={{ disabled }}
            disabled={disabled}
            onPress={() => onPick(slot)}
            className="min-h-[44px] justify-center rounded-md border border-border bg-surface px-4 active:bg-muted"
        >
            <Text weight="bold" className="text-dense" style={TABULAR}>
                {slot.startTime}
            </Text>
        </Pressable>
    );
}
