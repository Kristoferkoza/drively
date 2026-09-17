import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Link } from 'expo-router';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import {
    Button,
    FormField,
    Heading,
    KeyboardAvoiding,
    Plate,
    Screen,
    Text,
} from '@/components/ui';
import { ApiError } from '@/lib/api/client';
import { requestEmailVerification } from '@/lib/auth/api';
import { loginSchema, type LoginValues } from '@/lib/auth/schemas';
import { useSession } from '@/lib/auth/session';
import { BRAND_NAME } from '@/lib/brand';
import { authRoutes } from '@/lib/routes';

export default function LoginScreen() {
    const { signIn } = useSession();
    const [formError, setFormError] = useState<string | null>(null);
    // Set when the account exists but its address was never confirmed. Without
    // it the only way to a fresh link was to register again, which the taken
    // address refuses.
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
            <KeyboardAvoiding className="flex-1">
                {/* A scroller by construction rather than by luck (the same
                    fix `rejestracja.tsx` and `reset-hasla` already carry): a
                    fixed-height centred column left the keyboard covering the
                    password field the moment it opened, on any device short
                    enough that the two do not both fit. */}
                <ScrollView
                    contentContainerClassName="grow justify-center gap-8 px-6"
                    keyboardShouldPersistTaps="handled"
                >
                    {/* The app's own mark rather than a stock icon in a tile:
                        the plate is what every screen inside carries, so the
                        first screen is where it should be introduced
                        (DESIGN.md §5). */}
                    <View className="gap-3">
                        <Plate sign="L" tone="brand" size="lg" />
                        <Heading className="text-display">{BRAND_NAME}</Heading>
                        <Text className="text-muted-foreground">
                            Zaloguj się do swojego konta
                        </Text>
                    </View>

                    <View className="gap-4">
                        <FormField
                            control={control}
                            name="email"
                            label="E-mail"
                            error={errors.email?.message}
                            placeholder="jan@przyklad.pl"
                            autoCapitalize="none"
                            autoComplete="email"
                            keyboardType="email-address"
                            inputMode="email"
                        />

                        <FormField
                            control={control}
                            name="password"
                            label="Hasło"
                            error={errors.password?.message}
                            placeholder="Twoje hasło"
                            secureTextEntry
                            autoCapitalize="none"
                            autoComplete="current-password"
                        />

                        {formError && (
                            <Text
                                className="text-dense text-destructive"
                                accessibilityRole="alert"
                            >
                                {formError}
                            </Text>
                        )}

                        {unverifiedEmail && !resent && (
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
                        )}

                        {resent && (
                            <Text className="text-dense text-muted-foreground">
                                Jeśli ten adres wymaga potwierdzenia, wiadomość
                                jest już w drodze.
                            </Text>
                        )}

                        <Button
                            onPress={handleSubmit(onSubmit)}
                            loading={isSubmitting}
                        >
                            Zaloguj się
                        </Button>

                        {/* Side by side, not stacked. Three full-width buttons
                            in a column give the same weight to signing in, to
                            registering and to a forgotten password, and only
                            the first is why anybody opened this screen.
                            Registration still has to be here at all: without it
                            the app from the store is a dead end for anybody who
                            does not already have an account. */}
                        <View className="flex-row justify-center gap-2">
                            <Link href={authRoutes.register.format()} asChild>
                                <Button variant="ghost" size="sm">
                                    Załóż konto
                                </Button>
                            </Link>

                            <Link
                                href={authRoutes.passwordReset.format()}
                                asChild
                            >
                                <Button variant="ghost" size="sm">
                                    Nie pamiętam hasła
                                </Button>
                            </Link>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoiding>
        </Screen>
    );
}

/** The backend marks an unconfirmed account with its own code, not a status. */
function isEmailNotVerified(error: unknown): boolean {
    return (
        error instanceof ApiError && error.codes.includes('email_not_verified')
    );
}
