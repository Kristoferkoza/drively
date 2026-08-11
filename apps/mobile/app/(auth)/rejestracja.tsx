import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Link } from 'expo-router';

import { zodResolver } from '@hookform/resolvers/zod';
import { MailCheck, UserPlus } from 'lucide-react-native';
import { Controller, useForm } from 'react-hook-form';

import {
    Button,
    Checkbox,
    Field,
    Heading,
    Input,
    Screen,
    SignTile,
    Text,
} from '@/components/ui';
import { ApiError } from '@/lib/api/client';
import { register, requestEmailVerification } from '@/lib/auth/api';
import { registerSchema, type RegisterValues } from '@/lib/auth/schemas';
import { WEB_URL } from '@/lib/env';

const EMPTY_FORM: RegisterValues = {
    firstName: '',
    lastName: '',
    birthDate: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    confirmData: false,
    acceptTerms: false,
    acceptPrivacy: false,
};

/**
 * "Account created, address unconfirmed" (L26-MOB-A01).
 *
 * A separate state rather than a toast, because it is where the journey
 * actually pauses: nothing else can happen until somebody opens their inbox.
 * The address is repeated back so a typo is visible here, where fixing it costs
 * one more registration, rather than after ten minutes of waiting.
 */
function VerificationPending({ email }: { email: string }) {
    const [resent, setResent] = useState(false);
    const [resending, setResending] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const resend = async () => {
        setError(null);
        setResending(true);
        try {
            await requestEmailVerification(email);
            setResent(true);
        } catch (caught) {
            setError(
                caught instanceof ApiError
                    ? caught.message
                    : 'Nie udało się wysłać wiadomości. Spróbuj ponownie.',
            );
        } finally {
            setResending(false);
        }
    };

    return (
        <Screen>
            <View className="flex-1 justify-center gap-8 px-6">
                <View className="gap-3">
                    <SignTile icon={MailCheck} variant="solid" size="lg" />
                    <Heading className="text-3xl">Sprawdź pocztę</Heading>
                    <Text className="text-muted-foreground">
                        Konto jest założone, ale zanim się zalogujesz, potwierdź
                        adres. Wysłaliśmy link na {email}.
                    </Text>
                </View>

                <View className="gap-3">
                    {resent ? (
                        <Text className="text-sm text-muted-foreground">
                            Jeśli konto z tym adresem wymaga potwierdzenia,
                            wiadomość jest już w drodze.
                        </Text>
                    ) : null}

                    {error ? (
                        <Text
                            className="text-sm text-destructive"
                            accessibilityRole="alert"
                        >
                            {error}
                        </Text>
                    ) : null}

                    <Button
                        variant="outline"
                        onPress={() => void resend()}
                        loading={resending}
                    >
                        Wyślij link jeszcze raz
                    </Button>

                    <Link href="/login" asChild>
                        <Button variant="ghost">Wróć do logowania</Button>
                    </Link>
                </View>
            </View>
        </Screen>
    );
}

export default function RegisterScreen() {
    const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const {
        control,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<RegisterValues>({
        resolver: zodResolver(registerSchema),
        defaultValues: EMPTY_FORM,
    });

    const onSubmit = async (values: RegisterValues) => {
        setFormError(null);
        try {
            await register(values);
            setRegisteredEmail(values.email.trim().toLowerCase());
        } catch (caught) {
            // A taken address is the one failure with a field to point at, and
            // pointing at it is the difference between "spróbuj ponownie" and
            // knowing that this account already exists.
            const takenEmail =
                caught instanceof ApiError &&
                caught.status === 400 &&
                getFirstEmailError(caught.data);

            if (takenEmail) {
                setError('email', { message: takenEmail });
                return;
            }

            setFormError(
                caught instanceof ApiError
                    ? caught.message
                    : 'Nie udało się założyć konta. Spróbuj ponownie.',
            );
        }
    };

    if (registeredEmail) return <VerificationPending email={registeredEmail} />;

    return (
        <Screen>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                className="flex-1"
            >
                <ScrollView
                    contentContainerClassName="gap-8 px-6 py-10"
                    keyboardShouldPersistTaps="handled"
                >
                    <View className="gap-3">
                        <SignTile icon={UserPlus} variant="solid" size="lg" />
                        <Heading className="text-3xl">Załóż konto</Heading>
                        <Text className="text-muted-foreground">
                            Kilka danych i możesz zacząć szukać szkoły jazdy.
                        </Text>
                    </View>

                    <View className="gap-4">
                        <Controller
                            control={control}
                            name="firstName"
                            render={({
                                field: { onChange, onBlur, value },
                            }) => (
                                <Field
                                    label="Imię"
                                    error={errors.firstName?.message}
                                >
                                    <Input
                                        placeholder="Jan"
                                        autoComplete="given-name"
                                        value={value}
                                        onChangeText={onChange}
                                        onBlur={onBlur}
                                        accessibilityLabel="Imię"
                                    />
                                </Field>
                            )}
                        />

                        <Controller
                            control={control}
                            name="lastName"
                            render={({
                                field: { onChange, onBlur, value },
                            }) => (
                                <Field
                                    label="Nazwisko"
                                    error={errors.lastName?.message}
                                >
                                    <Input
                                        placeholder="Kowalski"
                                        autoComplete="family-name"
                                        value={value}
                                        onChangeText={onChange}
                                        onBlur={onBlur}
                                        accessibilityLabel="Nazwisko"
                                    />
                                </Field>
                            )}
                        />

                        <Controller
                            control={control}
                            name="birthDate"
                            render={({
                                field: { onChange, onBlur, value },
                            }) => (
                                <Field
                                    label="Data urodzenia"
                                    error={errors.birthDate?.message}
                                >
                                    <Input
                                        placeholder="RRRR-MM-DD"
                                        autoCapitalize="none"
                                        keyboardType="numbers-and-punctuation"
                                        value={value}
                                        onChangeText={onChange}
                                        onBlur={onBlur}
                                        accessibilityLabel="Data urodzenia"
                                    />
                                </Field>
                            )}
                        />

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

                        <Controller
                            control={control}
                            name="phone"
                            render={({
                                field: { onChange, onBlur, value },
                            }) => (
                                <Field
                                    label="Telefon"
                                    error={errors.phone?.message}
                                >
                                    <Input
                                        placeholder="+48 600 100 200"
                                        autoComplete="tel"
                                        keyboardType="phone-pad"
                                        value={value}
                                        onChangeText={onChange}
                                        onBlur={onBlur}
                                        accessibilityLabel="Telefon"
                                    />
                                </Field>
                            )}
                        />

                        <Controller
                            control={control}
                            name="password"
                            render={({
                                field: { onChange, onBlur, value },
                            }) => (
                                <Field
                                    label="Hasło"
                                    error={errors.password?.message}
                                >
                                    <Input
                                        placeholder="Minimum 10 znaków"
                                        secureTextEntry
                                        autoCapitalize="none"
                                        autoComplete="new-password"
                                        value={value}
                                        onChangeText={onChange}
                                        onBlur={onBlur}
                                        accessibilityLabel="Hasło"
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
                    </View>

                    <View className="gap-2">
                        <Controller
                            control={control}
                            name="confirmData"
                            render={({ field: { onChange, value } }) => (
                                <Checkbox
                                    label="Potwierdzam poprawność podanych danych"
                                    checked={value}
                                    onChange={onChange}
                                    error={errors.confirmData?.message}
                                />
                            )}
                        />
                        <Controller
                            control={control}
                            name="acceptTerms"
                            render={({ field: { onChange, value } }) => (
                                <Checkbox
                                    label="Akceptuję regulamin"
                                    checked={value}
                                    onChange={onChange}
                                    error={errors.acceptTerms?.message}
                                    document={{
                                        label: 'Przeczytaj regulamin',
                                        url: `${WEB_URL}/regulamin`,
                                    }}
                                />
                            )}
                        />
                        <Controller
                            control={control}
                            name="acceptPrivacy"
                            render={({ field: { onChange, value } }) => (
                                <Checkbox
                                    label="Akceptuję politykę prywatności"
                                    checked={value}
                                    onChange={onChange}
                                    error={errors.acceptPrivacy?.message}
                                    document={{
                                        label: 'Przeczytaj politykę prywatności',
                                        url: `${WEB_URL}/polityka-prywatnosci`,
                                    }}
                                />
                            )}
                        />
                    </View>

                    <View className="gap-3">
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
                            Załóż konto
                        </Button>

                        <Link href="/login" asChild>
                            <Button variant="ghost">
                                Mam już konto, zaloguj mnie
                            </Button>
                        </Link>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </Screen>
    );
}

/** The backend answers `{ email: ["..."] }` for an address already in use. */
function getFirstEmailError(data: unknown): string | null {
    if (!data || typeof data !== 'object') return null;
    const emailErrors = (data as { email?: unknown }).email;
    if (!Array.isArray(emailErrors)) return null;
    const first = emailErrors[0];
    return typeof first === 'string' ? first : null;
}
