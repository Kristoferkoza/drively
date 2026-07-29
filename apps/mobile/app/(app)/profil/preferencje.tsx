import { useState } from 'react';
import { Switch, View } from 'react-native';
import { Stack } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { Card, QueryState, Screen, Text } from '@/components/ui';
import {
    fetchNotificationPreferences,
    updateNotificationPreferences,
    type NotificationPreferences,
} from '@/features/account/api';
import { ApiError } from '@/lib/api/client';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

const PREFERENCES_QUERY_KEY = ['notification-preferences'];

const CHANNELS: {
    key: keyof NotificationPreferences;
    label: string;
    description: string;
}[] = [
    {
        key: 'push',
        label: 'Powiadomienia w telefonie',
        description: 'Najszybszy kanał — przypomnienia trafiają na ekran.',
    },
    {
        key: 'email',
        label: 'E-mail',
        description: 'Podsumowania i potwierdzenia na skrzynkę.',
    },
    {
        key: 'sms',
        label: 'SMS',
        description: 'Tylko najważniejsze zmiany terminów.',
    },
];

const TOPICS: {
    key: keyof NotificationPreferences;
    label: string;
    description: string;
}[] = [
    {
        key: 'lessonReminders',
        label: 'Przypomnienia o jazdach',
        description: 'Zbliżający się termin i zmiany w umówionej jeździe.',
    },
    {
        key: 'examReminders',
        label: 'Przypomnienia o egzaminach',
        description: 'Terminy egzaminów wewnętrznych i państwowych.',
    },
    {
        key: 'progressUpdates',
        label: 'Postęp kursu',
        description: 'Zaliczone godziny, formalności i gotowość do egzaminu.',
    },
    {
        key: 'marketing',
        label: 'Nowości i promocje',
        description:
            'Informacje o ofercie. Możesz je wyłączyć w każdej chwili.',
    },
];

export default function PreferencesScreen() {
    const queryClient = useQueryClient();
    const [saveError, setSaveError] = useState<string | null>(null);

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
        mutationFn: updateNotificationPreferences,
        // A switch that does not move when tapped feels broken, so the toggle
        // flips immediately and the server answer replaces it. On failure the
        // previous value is put back and the row explains why.
        onMutate: async (patch) => {
            await queryClient.cancelQueries({
                queryKey: PREFERENCES_QUERY_KEY,
            });
            const previous = queryClient.getQueryData<NotificationPreferences>(
                PREFERENCES_QUERY_KEY,
            );
            if (previous) {
                queryClient.setQueryData(PREFERENCES_QUERY_KEY, {
                    ...previous,
                    ...patch,
                });
            }
            return { previous };
        },
        onError: (mutationError, _patch, context) => {
            if (context?.previous) {
                queryClient.setQueryData(
                    PREFERENCES_QUERY_KEY,
                    context.previous,
                );
            }
            setSaveError(
                mutationError instanceof ApiError
                    ? mutationError.message
                    : 'Nie udało się zapisać ustawienia. Spróbuj ponownie.',
            );
        },
        onSuccess: (updated) => {
            setSaveError(null);
            queryClient.setQueryData(PREFERENCES_QUERY_KEY, updated);
        },
    });

    return (
        <Screen scroll className="gap-6 p-6" edges={['bottom']}>
            <Stack.Screen
                options={{ headerShown: true, title: 'Powiadomienia' }}
            />

            <QueryState
                isLoading={isLoading}
                isError={!!error}
                onRetry={refetch}
                errorText="Nie udało się wczytać ustawień powiadomień."
            >
                {preferences ? (
                    <View className="gap-6">
                        {saveError ? (
                            <Text
                                className="text-sm text-destructive"
                                accessibilityRole="alert"
                            >
                                {saveError}
                            </Text>
                        ) : null}

                        <View className="gap-2">
                            <Text weight="bold">Kanały</Text>
                            <Card className="gap-4">
                                {CHANNELS.map((item) => (
                                    <ToggleRow
                                        key={item.key}
                                        label={item.label}
                                        description={item.description}
                                        value={preferences[item.key]}
                                        onChange={(next) =>
                                            mutation.mutate({
                                                [item.key]: next,
                                            })
                                        }
                                    />
                                ))}
                            </Card>
                        </View>

                        <View className="gap-2">
                            <Text weight="bold">O czym powiadamiać</Text>
                            <Card className="gap-4">
                                {TOPICS.map((item) => (
                                    <ToggleRow
                                        key={item.key}
                                        label={item.label}
                                        description={item.description}
                                        value={preferences[item.key]}
                                        onChange={(next) =>
                                            mutation.mutate({
                                                [item.key]: next,
                                            })
                                        }
                                    />
                                ))}
                            </Card>
                        </View>

                        <Text className="text-sm text-muted-foreground">
                            Powiadomienia o zmianach w umówionej jeździe
                            docierają zawsze — od nich zależy, czy stawisz się
                            na miejscu.
                        </Text>
                    </View>
                ) : null}
            </QueryState>
        </Screen>
    );
}

function ToggleRow({
    label,
    description,
    value,
    onChange,
}: {
    label: string;
    description: string;
    value: boolean;
    onChange: (next: boolean) => void;
}) {
    const colors = useThemeColors();

    return (
        <View className="flex-row items-center gap-3">
            <View className="flex-1 gap-0.5">
                <Text>{label}</Text>
                <Text className="text-sm text-muted-foreground">
                    {description}
                </Text>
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
