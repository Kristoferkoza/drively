import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';

import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound, ShieldCheck } from 'lucide-react-native';
import { Controller, useForm } from 'react-hook-form';

import {
    Button,
    Field,
    Heading,
    Input,
    Screen,
    SignTile,
    Text,
} from '@/components/ui';
import { ApiError } from '@/lib/api/client';
import { confirmPasswordReset } from '@/lib/auth/api';
import {
    passwordResetConfirmSchema,
    type PasswordResetConfirmValues,
} from '@/lib/auth/schemas';

/**
 * Setting a new password from the link in the message (L26-MOB-A02).
 *
 * The same mechanism as confirming an address: `drively://reset-hasla/<uid>/<token>`
 * lands here, and the pair travels straight to the backend, which is the only
 * place that can tell whether it is still valid.
 *
 * An expired link is not a dead end. It says what happened and offers the one
 * action that helps, asking for a new one, because somebody who got here has
 * already forgotten their password and cannot be sent back to the login to
 * work it out.
 */
export default function PasswordResetConfirmScreen() {
    const { uid, token } = useLocalSearchParams<{
        uid: string;
        token: string;
    }>();
    const [done, setDone] = useState(false);
    const [linkFailed, setLinkFailed] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const {
        control,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<PasswordResetConfirmValues>({
        resolver: zodResolver(passwordResetConfirmSchema),
        defaultValues: { newPassword: '', confirmPassword: '' },
    });

    const onSubmit = async (values: PasswordResetConfirmValues) => {
        setFormError(null);
        try {
            await confirmPasswordReset({ uid, token, ...values });
            setDone(true);
        } catch (error) {
            if (!(error instanceof ApiError)) {
                setFormError('Nie udało się ustawić hasła. Spróbuj ponownie.');
                return;
            }

            const tokenError = getFieldError(error.data, 'token');
            if (tokenError) {
                setLinkFailed(true);
                setFormError(tokenError);
                return;
            }

            const passwordError =
                getFieldError(error.data, 'newPassword') ??
                getFieldError(error.data, 'confirmPassword');
            if (passwordError) {
                setError('newPassword', { message: passwordError });
                return;
            }

            setFormError(error.message);
        }
    };

    if (done) {
        return (
            <Screen>
                <View className="flex-1 justify-center gap-8 px-6">
                    <View className="gap-3">
                        <SignTile
                            icon={ShieldCheck}
                            variant="solid"
                            size="lg"
                        />
                        <Heading className="text-3xl">Hasło ustawione</Heading>
                        <Text className="text-muted-foreground">
                            Zaloguj się nowym hasłem.
                        </Text>
                    </View>

                    <Link href="/login" asChild>
                        <Button>Zaloguj się</Button>
                    </Link>
                </View>
            </Screen>
        );
    }

    if (linkFailed) {
        return (
            <Screen>
                <View className="flex-1 justify-center gap-8 px-6">
                    <View className="gap-3">
                        <SignTile icon={KeyRound} variant="solid" size="lg" />
                        <Heading className="text-3xl">
                            Link już nie działa
                        </Heading>
                        <Text className="text-muted-foreground">
                            {formError ??
                                'Link resetowania hasła jest nieprawidłowy albo wygasł.'}
                        </Text>
                    </View>

                    <Link href="/reset-hasla" asChild>
                        <Button>Poproś o nowy link</Button>
                    </Link>
                </View>
            </Screen>
        );
    }

    return (
        <Screen>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                className="flex-1"
            >
                <View className="flex-1 justify-center gap-8 px-6">
                    <View className="gap-3">
                        <SignTile icon={KeyRound} variant="solid" size="lg" />
                        <Heading className="text-3xl">Nowe hasło</Heading>
                        <Text className="text-muted-foreground">
                            Ustaw hasło, którym będziesz się logować.
                        </Text>
                    </View>

                    <View className="gap-4">
                        <Controller
                            control={control}
                            name="newPassword"
                            render={({
                                field: { onChange, onBlur, value },
                            }) => (
                                <Field
                                    label="Nowe hasło"
                                    error={errors.newPassword?.message}
                                >
                                    <Input
                                        placeholder="Minimum 10 znaków"
                                        secureTextEntry
                                        autoCapitalize="none"
                                        autoComplete="new-password"
                                        value={value}
                                        onChangeText={onChange}
                                        onBlur={onBlur}
                                        accessibilityLabel="Nowe hasło"
                                    />
                                </Field>
                            )}
                        />

                        <Controller
                            control={control}
                            name="confirmPassword"
                            render={({
                                field: { onChange, onBlur, value },
                            }) => (
                                <Field
                                    label="Powtórz hasło"
                                    error={errors.confirmPassword?.message}
                                >
                                    <Input
                                        placeholder="Powtórz hasło"
                                        secureTextEntry
                                        autoCapitalize="none"
                                        autoComplete="new-password"
                                        value={value}
                                        onChangeText={onChange}
                                        onBlur={onBlur}
                                        accessibilityLabel="Powtórz hasło"
                                    />
                                </Field>
                            )}
                        />

                        {formError ? (
                            <Text
                                className="text-sm text-destructive"
                                accessibilityRole="alert"
                            >
                                {formError}
                            </Text>
                        ) : null}

                        <Button
                            onPress={handleSubmit(onSubmit)}
                            loading={isSubmitting}
                        >
                            Ustaw hasło
                        </Button>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Screen>
    );
}

/** DRF answers `{ field: "..." }` or `{ field: ["..."] }` depending on the rule. */
function getFieldError(data: unknown, field: string): string | null {
    if (!data || typeof data !== 'object') return null;
    const value = (data as Record<string, unknown>)[field];
    if (typeof value === 'string') return value;
    if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
    return null;
}
