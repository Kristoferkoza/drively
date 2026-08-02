import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { Link } from 'expo-router';

import { zodResolver } from '@hookform/resolvers/zod';
import { Car } from 'lucide-react-native';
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
import { requestEmailVerification } from '@/lib/auth/api';
import { loginSchema, type LoginValues } from '@/lib/auth/schemas';
import { useSession } from '@/lib/auth/session';

export default function LoginScreen() {
    const { signIn } = useSession();
    const [formError, setFormError] = useState<string | null>(null);
    // Set when the account exists but its address was never confirmed. Without
    // it the only way to a fresh link was to register again, which the taken
    // address refuses (L26-MOB-A01).
    const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
    const [resent, setResent] = useState(false);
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
        setUnverifiedEmail(null);
        setResent(false);
        try {
            await signIn(email.trim(), password);
            // The (auth) layout redirects to "/" once the session flips to authenticated.
        } catch (error) {
            if (isEmailNotVerified(error)) {
                setUnverifiedEmail(email.trim().toLowerCase());
            }
            setFormError(
                error instanceof ApiError
                    ? error.message
                    : 'Coś poszło nie tak. Spróbuj ponownie.',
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
                        <SignTile icon={Car} variant="solid" size="lg" />
                        <Heading className="text-3xl">Drively</Heading>
                        <Text className="text-muted-foreground">
                            Zaloguj się do swojego konta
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
                                )}
                            />
                        </Field>

                        <Field label="Hasło" error={errors.password?.message}>
                            <Controller
                                control={control}
                                name="password"
                                render={({
                                    field: { onChange, onBlur, value },
                                }) => (
                                    <Input
                                        placeholder="Twoje hasło"
                                        secureTextEntry
                                        autoCapitalize="none"
                                        autoComplete="current-password"
                                        value={value}
                                        onChangeText={onChange}
                                        onBlur={onBlur}
                                        accessibilityLabel="Hasło"
                                    />
                                )}
                            />
                        </Field>

                        {formError ? (
                            <Text
                                className="text-sm text-destructive"
                                accessibilityRole="alert"
                            >
                                {formError}
                            </Text>
                        ) : null}

                        {unverifiedEmail && !resent ? (
                            <Button
                                variant="outline"
                                onPress={() => {
                                    void requestEmailVerification(
                                        unverifiedEmail,
                                    ).finally(() => setResent(true));
                                }}
                            >
                                Wyślij link potwierdzający jeszcze raz
                            </Button>
                        ) : null}

                        {resent ? (
                            <Text className="text-sm text-muted-foreground">
                                Jeśli ten adres wymaga potwierdzenia, wiadomość
                                jest już w drodze.
                            </Text>
                        ) : null}

                        <Button
                            onPress={handleSubmit(onSubmit)}
                            loading={isSubmitting}
                        >
                            Zaloguj się
                        </Button>

                        {/* Without this the app from the store is a dead end
                            for anybody who does not already have an account
                            (L26-MOB-A01). */}
                        <Link href="/rejestracja" asChild>
                            <Button variant="ghost">Załóż konto</Button>
                        </Link>

                        <Link href="/reset-hasla" asChild>
                            <Button variant="ghost">Nie pamiętam hasła</Button>
                        </Link>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Screen>
    );
}

/** The backend marks an unconfirmed account with its own code, not a status. */
function isEmailNotVerified(error: unknown): boolean {
    if (!(error instanceof ApiError)) return false;
    const data = error.data;
    if (!data || typeof data !== 'object') return false;
    return (data as { code?: string }).code === 'email_not_verified';
}
