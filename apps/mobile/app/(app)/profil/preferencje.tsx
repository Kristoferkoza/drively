import { useState } from 'react';
import { Switch, View } from 'react-native';
import { Stack } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
    Card,
    Group,
    QueryState,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import {
    fetchMe,
    fetchNotificationPreferences,
    updateNotificationPreferences,
    type NotificationPreferences,
} from '@/features/account/api';
import { NOTIFICATION_CHANNELS } from '@/features/account/notificationChannels';
import { ApiError } from '@/lib/api/client';
import { cn } from '@/lib/cn';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

const PREFERENCES_QUERY_KEY = ['notification-preferences'];

/**
 * The topics a learner switches, each described by what its own switch decides.
 *
 * The reminder row used to promise the termin and the zmiany of a booked
 * lesson. It decides neither reschedules nor cancellations: those are created
 * in apps/backend/apps/schools/services/lesson_mutations.py with no preference
 * check at all, which is why they get a block of their own further down. The
 * switch governs exactly one thing, the reminder generated within
 * REMINDER_WINDOW_HOURS (24) of the lesson.
 */
const TOPICS: {
    key: keyof NotificationPreferences;
    label: string;
    description: string;
}[] = [
    {
        key: 'lessonReminders',
        label: 'Przypomnienia o jazdach',
        description: 'Sygnał na dobę przed umówioną jazdą.',
    },
    {
        key: 'examReminders',
        label: 'Przypomnienia o egzaminach',
        description: 'Terminy egzaminów wewnętrznych i państwowych.',
    },
    {
        key: 'marketing',
        label: 'Nowości i promocje',
        description:
            'Informacje o ofercie. Możesz je wyłączyć w każdej chwili.',
    },
];

/** One switch and its new value, so a failure knows which row to report on. */
type PreferenceEdit = {
    key: keyof NotificationPreferences;
    value: boolean;
};

/**
 * Where notifications reach this account, and which topics produce them.
 *
 * The one fact this screen has to state correctly is that the platform channel
 * is unconditional. `normalize_delivery_channels`
 * (apps/backend/apps/users/services/notifications.py) defaults every
 * notification to PLATFORM and writes it DELIVERED on the spot, so whatever
 * the product sends is already waiting on the notifications list in the app.
 * The `email` switch only decides whether an extra EMAIL delivery row is
 * appended, and `delivery_channels=` is passed in exactly one place in the
 * whole backend (schools/services/lesson_reminders.py). E-mail therefore adds
 * a copy and silences nothing; copy saying otherwise would send a learner away
 * believing reminders had stopped while they kept arriving.
 *
 * That is what earns the card its marker: it names the object of the screen,
 * delivery, and it answers "does anything reach me at all" the way the backend
 * actually behaves. It is not a gate over the topics below it.
 */
export default function PreferencesScreen() {
    const queryClient = useQueryClient();
    // Which row failed, not only what went wrong. One message at the top of a
    // scrolling list belongs to whichever switch was last touched, and on a
    // phone that switch is usually no longer on screen.
    const [saveError, setSaveError] = useState<{
        key: keyof NotificationPreferences;
        message: string;
    } | null>(null);

    // Same key and queryFn as the other account screens, so this is a cache
    // hit. It only names the mailbox a copy would go to, and a missing line is
    // the honest degradation when it is not there.
    const me = useQuery({ queryKey: ['me'], queryFn: fetchMe });

    const {
        data: preferences,
        isLoading,
        error,
        refetch,
    } = useQuery({
        queryKey: PREFERENCES_QUERY_KEY,
        queryFn: fetchNotificationPreferences,
    });

    useAuthErrorSignOut(error);

    const mutation = useMutation({
        mutationFn: ({ key, value }: PreferenceEdit) =>
            updateNotificationPreferences({ [key]: value }),
        // A switch that does not move when tapped feels broken, so the toggle
        // flips immediately and the server answer replaces it. On failure the
        // previous value is put back and the row explains why.
        onMutate: async ({ key, value }) => {
            await queryClient.cancelQueries({
                queryKey: PREFERENCES_QUERY_KEY,
            });
            const previous = queryClient.getQueryData<NotificationPreferences>(
                PREFERENCES_QUERY_KEY,
            );
            if (previous) {
                queryClient.setQueryData(PREFERENCES_QUERY_KEY, {
                    ...previous,
                    [key]: value,
                });
            }
            return { previous };
        },
        onError: (mutationError, edit, context) => {
            if (context?.previous) {
                queryClient.setQueryData(
                    PREFERENCES_QUERY_KEY,
                    context.previous,
                );
            }
            setSaveError({
                key: edit.key,
                message:
                    mutationError instanceof ApiError
                        ? mutationError.message
                        : 'Nie udało się zapisać ustawienia. Spróbuj ponownie.',
            });
        },
        onSuccess: (updated) => {
            setSaveError(null);
            queryClient.setQueryData(PREFERENCES_QUERY_KEY, updated);
        },
    });

    // The one fact here that varies, and it names the channel it is about. A
    // stat reading "Dostarczanie: wyłączone" was false in every reading: the
    // platform channel is unconditional and no switch on this screen touches
    // it. What the account chose is the e-mail copy, so that is what it says.
    const stats = preferences
        ? [
              {
                  label: 'Kopia na e-mail',
                  value: preferences.email ? 'Włączona' : 'Wyłączona',
              },
          ]
        : [];

    const isError = !!error;

    return (
        <Screen
            scroll
            edges={['bottom']}
            onRefresh={() => Promise.all([me.refetch(), refetch()])}
        >
            <Stack.Screen options={{ title: 'Powiadomienia' }} />

            <ScreenHeader
                // No plate: an account has no short fact to carry on one, and
                // an initial cut out of an address is decoration. The address
                // sits where bezpieczenstwo.tsx already puts it, which is also
                // where it explains the stat beside it.
                eyebrow={me.data?.email}
                title="Gdzie docierają powiadomienia"
                stats={stats}
            />

            {/* The rows run edge to edge, so the page carries no gutter of its
                own. QueryState pads neither its skeleton nor its error, so the
                gutter is handed back in exactly those two states. */}
            <View className={cn('pb-6', (isLoading || isError) && 'px-5')}>
                <QueryState
                    skeleton="list"
                    loadingLabel="Wczytuję ustawienia powiadomień"
                    isLoading={isLoading}
                    isError={isError}
                    onRetry={refetch}
                    errorText="Nie udało się wczytać ustawień powiadomień."
                >
                    {preferences && (
                        <>
                            <View className="px-5 pt-5">
                                <Card weight="hero" marker className="gap-4">
                                    <View className="gap-1">
                                        <Text weight="bold">
                                            Powiadomienia czekają w aplikacji
                                        </Text>
                                        {/* Scoped to what actually leaves by
                                            e-mail today. The backend attaches
                                            the EMAIL channel in exactly one
                                            place, the lesson reminder
                                            (services/lesson_reminders.py);
                                            exam reminders and marketing fall
                                            back to the in-app channel. A
                                            promise of an e-mail copy for every
                                            topic is one the server does not
                                            keep, and the learner cannot tell
                                            that from a broken mailbox. */}
                                        <Text className="text-dense text-muted-foreground">
                                            Powiadomienia z włączonych tematów
                                            zawsze trafiają na listę powiadomień
                                            w aplikacji. E-mailem wysyłamy
                                            dodatkowo przypomnienia o jazdach.
                                            Wyłączenie e-maila niczego nie
                                            wycisza w aplikacji.
                                        </Text>
                                    </View>

                                    {/* Driven by the shared list, never by a
                                        literal here: the channel list is the decision
                                        that mobile offers only the channel the
                                        backend drains, and
                                        notificationChannels.test.ts pins it. */}
                                    {NOTIFICATION_CHANNELS.map((item) => (
                                        <ToggleRow
                                            key={item.key}
                                            label={item.label}
                                            description={item.description}
                                            value={preferences[item.key]}
                                            error={
                                                saveError?.key === item.key
                                                    ? saveError.message
                                                    : undefined
                                            }
                                            onChange={(value) =>
                                                mutation.mutate({
                                                    key: item.key,
                                                    value,
                                                })
                                            }
                                        />
                                    ))}
                                </Card>
                            </View>

                            <Group title="O czym powiadamiać">
                                {TOPICS.map((item, index) => (
                                    <ToggleRow
                                        key={item.key}
                                        label={item.label}
                                        description={item.description}
                                        value={preferences[item.key]}
                                        error={
                                            saveError?.key === item.key
                                                ? saveError.message
                                                : undefined
                                        }
                                        onChange={(value) =>
                                            mutation.mutate({
                                                key: item.key,
                                                value,
                                            })
                                        }
                                        className={cn(
                                            'px-5 py-3',
                                            index < TOPICS.length - 1 &&
                                                'border-b border-border',
                                        )}
                                    />
                                ))}
                            </Group>

                            {/* Its own block, under a heading that marks the
                                exception. Next to a switchable row it read as a
                                contradiction, because the two statements share
                                a subject and give it opposite rules. */}
                            <Group title="Zawsze włączone">
                                <View className="gap-0.5 px-5 py-3">
                                    <Text>
                                        Zmiana terminu i odwołanie jazdy
                                    </Text>
                                    <Text className="text-dense text-muted-foreground">
                                        Trafiają na listę w aplikacji
                                        niezależnie od ustawień powyżej. Od nich
                                        zależy, czy stawisz się na miejscu, więc
                                        nie mają przełącznika.
                                    </Text>
                                </View>
                            </Group>
                        </>
                    )}
                </QueryState>
            </View>
        </Screen>
    );
}

/**
 * One preference, as a row rather than as a card.
 *
 * The switch anchors to the top of the block instead of to its middle: the
 * description runs to two lines and a failure adds a third, and a control that
 * slides down the row as text appears under it reads as a different control.
 * Top-anchored rather than centred inside a fixed-height box, because a Switch
 * taller than that box has its hit area clipped on Android.
 */
function ToggleRow({
    label,
    description,
    value,
    error,
    onChange,
    className,
}: {
    label: string;
    description: string;
    value: boolean;
    /** Set only on the row whose own save failed. */
    error?: string;
    onChange: (next: boolean) => void;
    className?: string;
}) {
    const colors = useThemeColors();

    return (
        <View
            className={cn('min-h-[56px] flex-row items-start gap-3', className)}
        >
            <View className="flex-1 gap-0.5">
                <Text>{label}</Text>
                <Text className="text-dense text-muted-foreground">
                    {description}
                </Text>
                {error && (
                    <Text
                        className="text-dense text-destructive"
                        accessibilityRole="alert"
                    >
                        {error}
                    </Text>
                )}
            </View>
            {/* Switch is a native control, so its colors come from tokens as
                raw values rather than classes. */}
            <Switch
                value={value}
                onValueChange={onChange}
                accessibilityLabel={label}
                trackColor={{ false: colors.muted, true: colors.primary }}
                thumbColor={colors.surface}
                ios_backgroundColor={colors.muted}
            />
        </View>
    );
}
