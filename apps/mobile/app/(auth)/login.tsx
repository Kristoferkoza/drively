import { useState, type ReactNode } from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    Text,
    TextInput,
    View,
} from 'react-native';

import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';

import { ApiError } from '@/lib/api/client';
import { loginSchema, type LoginValues } from '@/lib/auth/schemas';
import { useSession } from '@/lib/auth/session';

export default function LoginScreen() {
    const { signIn } = useSession();
    const [formError, setFormError] = useState<string | null>(null);
    const {
        control,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<LoginValues>({
        resolver: zodResolver(loginSchema),
        defaultValues: { email: '', password: '' },
    });

    const onSubmit = async ({ email, password }: LoginValues) => {
        setFormError(null);
        try {
            await signIn(email.trim(), password);
            // The (auth) layout redirects to "/" once the session flips to authenticated.
        } catch (error) {
            setFormError(
                error instanceof ApiError
                    ? error.message
                    : 'Cos poszlo nie tak. Sprobuj ponownie.',
            );
        }
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            className="flex-1 bg-white"
        >
            <View className="flex-1 justify-center gap-8 px-6">
                <View className="gap-2">
                    <Text className="text-3xl font-bold text-slate-900">
                        Drively
                    </Text>
                    <Text className="text-base text-slate-500">
                        Zaloguj sie do swojego konta
                    </Text>
                </View>

                <View className="gap-4">
                    <Field label="E-mail" error={errors.email?.message}>
                        <Controller
                            control={control}
                            name="email"
                            render={({
                                field: { onChange, onBlur, value },
                            }) => (
                                <TextInput
                                    className="rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-900"
                                    placeholder="jan@przyklad.pl"
                                    placeholderTextColor="#94a3b8"
                                    autoCapitalize="none"
                                    autoComplete="email"
                                    keyboardType="email-address"
                                    inputMode="email"
                                    value={value}
                                    onChangeText={onChange}
                                    onBlur={onBlur}
                                    accessibilityLabel="E-mail"
                                />
                            )}
                        />
                    </Field>

                    <Field label="Haslo" error={errors.password?.message}>
                        <Controller
                            control={control}
                            name="password"
                            render={({
                                field: { onChange, onBlur, value },
                            }) => (
                                <TextInput
                                    className="rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-900"
                                    placeholder="Twoje haslo"
                                    placeholderTextColor="#94a3b8"
                                    secureTextEntry
                                    autoCapitalize="none"
                                    autoComplete="current-password"
                                    value={value}
                                    onChangeText={onChange}
                                    onBlur={onBlur}
                                    accessibilityLabel="Haslo"
                                />
                            )}
                        />
                    </Field>

                    {formError ? (
                        <Text
                            className="text-sm text-red-600"
                            accessibilityRole="alert"
                        >
                            {formError}
                        </Text>
                    ) : null}

                    <Pressable
                        onPress={handleSubmit(onSubmit)}
                        disabled={isSubmitting}
                        accessibilityRole="button"
                        className={`items-center rounded-xl bg-slate-900 py-4 ${
                            isSubmitting ? 'opacity-60' : 'active:opacity-80'
                        }`}
                    >
                        {isSubmitting ? (
                            <ActivityIndicator color="#ffffff" />
                        ) : (
                            <Text className="text-base font-bold text-white">
                                Zaloguj sie
                            </Text>
                        )}
                    </Pressable>
                </View>
            </View>
        </KeyboardAvoidingView>
    );
}

function Field({
    label,
    error,
    children,
}: {
    label: string;
    error?: string;
    children: ReactNode;
}) {
    return (
        <View className="gap-1.5">
            <Text className="text-sm font-bold text-slate-700">{label}</Text>
            {children}
            {error ? (
                <Text className="text-sm text-red-600">{error}</Text>
            ) : null}
        </View>
    );
}
