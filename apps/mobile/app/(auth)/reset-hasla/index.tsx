import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { Link } from 'expo-router';

import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound } from 'lucide-react-native';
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
import { requestPasswordReset } from '@/lib/auth/api';
import {
    passwordResetRequestSchema,
    type PasswordResetRequestValues,
} from '@/lib/auth/schemas';

/**
 * Asking for a reset link from the phone (L26-MOB-A02).
 *
 * The confirmation says the same thing whether or not the address has an
 * account, because the backend answers that way and a screen that knew more
 * would turn this form into a way of checking who is registered here.
 */
export default function PasswordResetRequestScreen() {
    const [sent, setSent] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const {
        control,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<PasswordResetRequestValues>({
        resolver: zodResolver(passwordResetRequestSchema),
        defaultValues: { email: '' },
    });

    const onSubmit = async ({ email }: PasswordResetRequestValues) => {
        setFormError(null);
        try {
            await requestPasswordReset(email);
            setSent(true);
        } catch (error) {
            setFormError(
                error instanceof ApiError
                    ? error.message
                    : 'Nie udało się wysłać wiadomości. Spróbuj ponownie.',
            );
        }
    };

    return (
        <Screen>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                className="flex-1"
            >
                <View className="flex-1 justify-center gap-8 px-6">
                    <View className="gap-3">
                        <SignTile icon={KeyRound} variant="solid" size="lg" />
                        <Heading className="text-3xl">
                            Nie pamiętasz hasła?
                        </Heading>
                        <Text className="text-muted-foreground">
                            Podaj adres, na który założono konto. Wyślemy link
                            do ustawienia nowego hasła.
                        </Text>
                    </View>

                    {sent ? (
                        <View className="gap-3">
                            <Text className="text-muted-foreground">
                                Jeśli konto z tym adresem istnieje, wiadomość
                                jest już w drodze. Otwórz link w telefonie, a
                                wrócisz tutaj.
                            </Text>
                            <Link href="/login" asChild>
                                <Button>Wróć do logowania</Button>
                            </Link>
                        </View>
                    ) : (
                        <View className="gap-4">
                            <Controller
                                control={control}
                                name="email"
                                render={({
                                    field: { onChange, onBlur, value },
                                }) => (
                                    <Field
                                        label="E-mail"
                                        error={errors.email?.message}
                                    >
                                        <Input
                                            placeholder="jan@przyklad.pl"
                                            autoCapitalize="none"
                                            autoComplete="email"
                                            keyboardType="email-address"
                                            inputMode="email"
                                            value={value}
                                            onChangeText={onChange}
                                            onBlur={onBlur}
                                            accessibilityLabel="E-mail"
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
                                Wyślij link
                            </Button>

                            <Link href="/login" asChild>
                                <Button variant="ghost">
                                    Wróć do logowania
                                </Button>
                            </Link>
                        </View>
                    )}
                </View>
            </KeyboardAvoidingView>
        </Screen>
    );
}
