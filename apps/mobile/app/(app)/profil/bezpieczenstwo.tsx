import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Monitor, ShieldAlert } from 'lucide-react-native';
import { Controller, useForm } from 'react-hook-form';

import {
    Badge,
    Button,
    Card,
    Field,
    Input,
    NavRow,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { fetchMe } from '@/features/account/api';
import {
    changePasswordSchema,
    type ChangePasswordValues,
} from '@/features/account/passwordSchemas';
import { changePassword, fetchLoginHistory } from '@/features/account/security';
import { ApiError } from '@/lib/api/client';
import { useSession } from '@/lib/auth/session';
import { formatDateTime } from '@/lib/date';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

export default function SecurityScreen() {
    const queryClient = useQueryClient();
    const { signIn, signOut } = useSession();
    const [formError, setFormError] = useState<string | null>(null);
    const [successNote, setSuccessNote] = useState<string | null>(null);

    const { data: user } = useQuery({ queryKey: ['me'], queryFn: fetchMe });
    const {
        data: history,
        isLoading,
        error,
        refetch,
    } = useQuery({ queryKey: ['login-history'], queryFn: fetchLoginHistory });

    useAuthErrorSignOut(error);

    const {
        control,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<ChangePasswordValues>({
        resolver: zodResolver(changePasswordSchema),
        defaultValues: {
            currentPassword: '',
            newPassword: '',
            confirmPassword: '',
        },
    });

    const onSubmit = async (values: ChangePasswordValues) => {
        setFormError(null);
        setSuccessNote(null);

        try {
            await changePassword(values);
        } catch (changeError) {
            setFormError(
                changeError instanceof ApiError
                    ? changeError.message
                    : 'Nie udało się zmienić hasła. Spróbuj ponownie.',
            );
            return;
        }

        // The change revoked every refresh token, including this device's. Sign
        // back in with the new password so the session survives instead of
        // dying quietly when the access token expires a quarter of an hour
        // later. If that fails, end the session honestly rather than leave a
        // half-authenticated app behind.
        try {
            if (!user?.email) throw new Error('missing email');
            await signIn(user.email, values.newPassword);
            reset();
            await queryClient.invalidateQueries({
                queryKey: ['login-history'],
            });
            setSuccessNote(
                'Hasło zmienione. Pozostałe urządzenia zostały wylogowane.',
            );
        } catch {
            await signOut();
        }
    };

    return (
        <Screen scroll className="gap-6 p-6" edges={['bottom']}>
            <Stack.Screen
                options={{ headerShown: true, title: 'Bezpieczeństwo' }}
            />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                className="gap-3"
            >
                <Text weight="bold">Zmiana hasła</Text>
                <Card className="gap-4">
                    <Field
                        label="Obecne hasło"
                        error={errors.currentPassword?.message}
                    >
                        <Controller
                            control={control}
                            name="currentPassword"
                            render={({
                                field: { onChange, onBlur, value },
                            }) => (
                                <Input
                                    value={value}
                                    onChangeText={onChange}
                                    onBlur={onBlur}
                                    secureTextEntry
                                    autoCapitalize="none"
                                    autoComplete="current-password"
                                    accessibilityLabel="Obecne hasło"
                                />
                            )}
                        />
                    </Field>

                    <Field
                        label="Nowe hasło"
                        error={errors.newPassword?.message}
                    >
                        <Controller
                            control={control}
                            name="newPassword"
                            render={({
                                field: { onChange, onBlur, value },
                            }) => (
                                <Input
                                    value={value}
                                    onChangeText={onChange}
                                    onBlur={onBlur}
                                    secureTextEntry
                                    autoCapitalize="none"
                                    autoComplete="new-password"
                                    accessibilityLabel="Nowe hasło"
                                />
                            )}
                        />
                    </Field>

                    <Field
                        label="Powtórz nowe hasło"
                        error={errors.confirmPassword?.message}
                    >
                        <Controller
                            control={control}
                            name="confirmPassword"
                            render={({
                                field: { onChange, onBlur, value },
                            }) => (
                                <Input
                                    value={value}
                                    onChangeText={onChange}
                                    onBlur={onBlur}
                                    secureTextEntry
                                    autoCapitalize="none"
                                    autoComplete="new-password"
                                    accessibilityLabel="Powtórz nowe hasło"
                                />
                            )}
                        />
                    </Field>

                    <Text className="text-sm text-muted-foreground">
                        Zmiana hasła wyloguje wszystkie pozostałe urządzenia. To
                        urządzenie zostanie zalogowane od nowa.
                    </Text>

                    {formError ? (
                        <Text
                            className="text-sm text-destructive"
                            accessibilityRole="alert"
                        >
                            {formError}
                        </Text>
                    ) : null}
                    {successNote ? (
                        <Text
                            className="text-sm text-success"
                            accessibilityRole="alert"
                        >
                            {successNote}
                        </Text>
                    ) : null}

                    <Button
                        onPress={handleSubmit(onSubmit)}
                        loading={isSubmitting}
                    >
                        Zmień hasło
                    </Button>
                </Card>
            </KeyboardAvoidingView>

            <View className="gap-3">
                <Text weight="bold">Ostatnie logowania</Text>
                <QueryState
                    isLoading={isLoading}
                    isError={!!error}
                    onRetry={refetch}
                    errorText="Nie udało się wczytać historii logowań."
                >
                    <Card className="gap-4">
                        {history?.length ? (
                            history.map((event) => (
                                <LoginEventRow
                                    key={event.id}
                                    device={event.device}
                                    location={event.location}
                                    date={event.date}
                                    current={event.current}
                                />
                            ))
                        ) : (
                            <Text className="text-muted-foreground">
                                Nie mamy jeszcze zapisanych logowań.
                            </Text>
                        )}
                    </Card>
                </QueryState>
            </View>

            <Card className="gap-0 p-0">
                <NavRow
                    icon={ShieldAlert}
                    label="Usuń konto"
                    description="Nieodwracalne. Wymaga potwierdzenia hasłem."
                    onPress={() => router.push('/profil/usun-konto')}
                />
            </Card>
        </Screen>
    );
}

function LoginEventRow({
    device,
    location,
    date,
    current,
}: {
    device: string;
    location: string;
    date: string;
    current: boolean;
}) {
    const colors = useThemeColors();

    return (
        <View className="flex-row items-start gap-3">
            <Monitor size={18} color={colors['muted-foreground']} />
            <View className="flex-1 gap-0.5">
                <View className="flex-row flex-wrap items-center gap-2">
                    <Text>{device || 'Nieznane urządzenie'}</Text>
                    {current ? (
                        <Badge variant="success">To urządzenie</Badge>
                    ) : null}
                </View>
                <Text className="text-sm text-muted-foreground">
                    {[formatDateTime(date), location]
                        .filter(Boolean)
                        .join(' · ')}
                </Text>
            </View>
        </View>
    );
}
