import { useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { Link } from 'expo-router';

import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch, type Control } from 'react-hook-form';

import {
    Button,
    Card,
    Checkbox,
    FormField,
    KeyboardAvoiding,
    Label,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { ApiError } from '@/lib/api/client';
import { register, requestEmailVerification } from '@/lib/auth/api';
import { registerSchema, type RegisterValues } from '@/lib/auth/schemas';
import { BRAND_NAME } from '@/lib/brand';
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
 * One question of the form: a rule that runs to the screen edge, one line
 * saying why we are asking, then the fields.
 *
 * The seven inputs used to stand in a single undifferentiated column, roughly
 * two and a half screenfuls of identical label-over-input pairs. Who you are,
 * where we write to and how you get back in are three different questions, and
 * a form that says so can be answered in three sittings instead of one scroll.
 */
function FormSection({
    title,
    note,
    children,
}: {
    title: string;
    note: string;
    children: ReactNode;
}) {
    return (
        <View className="mt-7">
            {/* The rule is full bleed on the right. A line that stops at the
                gutter reads as an underline on the label; one that touches the
                edge reads as the structure of the page. */}
            <View className="flex-row items-center gap-3 pl-5">
                <Label>{title}</Label>
                <View className="h-px flex-1 bg-border" />
            </View>
            <Text className="px-5 pt-2 text-caption text-muted-foreground">
                {note}
            </Text>
            <View className="gap-4 px-5 pt-4">{children}</View>
        </View>
    );
}

/**
 * The header, and the only live thing on the screen.
 *
 * The question somebody opens a registration form with is "how much more of
 * this is there", so that is the number the plate carries: answers given out of
 * answers required, counted from the fields themselves so it cannot drift.
 *
 * `useWatch` lives in this component rather than in the screen on purpose. A
 * watch in the screen re-renders all seven inputs on every keystroke; here a
 * keystroke re-renders the header alone.
 */
function RegisterHeader({ control }: { control: Control<RegisterValues> }) {
    const values = useWatch({ control });
    const typed = [
        values.firstName,
        values.lastName,
        values.birthDate,
        values.email,
        values.phone,
        values.password,
        values.confirmPassword,
    ];
    const agreed = [
        values.confirmData,
        values.acceptTerms,
        values.acceptPrivacy,
    ];
    // "Filled", not "correct": a malformed address still counts here, and the
    // field below it says what is wrong with it.
    const answered =
        typed.filter((value) => Boolean(value?.trim())).length +
        agreed.filter(Boolean).length;

    return (
        <ScreenHeader
            // The trade's own letter, the same mark the login screen carries as
            // its logo, inverted for the blue surface. Never an initial.
            plate="L"
            eyebrow={BRAND_NAME}
            title="Załóż konto"
            stats={[
                {
                    label: 'Wypełnione',
                    value: `${answered} z ${typed.length + agreed.length}`,
                },
            ]}
        />
    );
}

/**
 * "Account created, address unconfirmed" (L26-MOB-A01).
 *
 * A separate state rather than a toast, because it is where the journey
 * actually pauses: nothing else can happen until somebody opens their inbox.
 *
 * The address is the object of this screen, so it gets the screen's one card,
 * the marker on its edge and the largest type here. It used to be interpolated
 * into the middle of a paragraph, which made the one thing this state exists to
 * expose, a typo, the least emphasised text on it.
 */
function VerificationPending({
    email,
    onEditAddress,
}: {
    email: string;
    /** Back to the form with every value still typed in it. */
    onEditAddress: () => void;
}) {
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
        <Screen scroll className="pb-10">
            <ScreenHeader
                plate="L"
                eyebrow="Konto założone"
                title="Sprawdź pocztę"
            />

            <View className="px-5 pt-6">
                <Card weight="hero" marker className="gap-1.5">
                    <Label>Link poszedł na ten adres</Label>
                    {/* Selectable and never truncated: an address a reader
                        cannot check letter by letter does not do the job this
                        screen exists for. */}
                    <Text weight="bold" className="text-section" selectable>
                        {email}
                    </Text>
                    <Text className="text-dense text-muted-foreground">
                        Otwórz go na tym telefonie. Bez potwierdzenia adresu
                        logowanie się nie uda.
                    </Text>
                </Card>
            </View>

            <View className="mt-7 gap-3 px-5">
                <Text className="text-caption text-muted-foreground">
                    Nie ma wiadomości? Zajrzyj do spamu, a potem poproś o nią
                    jeszcze raz.
                </Text>

                {resent && (
                    <Text className="text-dense text-muted-foreground">
                        Jeśli konto z tym adresem wymaga potwierdzenia,
                        wiadomość jest już w drodze.
                    </Text>
                )}

                {error && (
                    <Text
                        className="text-dense text-destructive"
                        accessibilityRole="alert"
                    >
                        {error}
                    </Text>
                )}

                <Button
                    variant="outline"
                    onPress={() => void resend()}
                    loading={resending}
                >
                    Wyślij link jeszcze raz
                </Button>

                {/* Two peers side by side rather than a third full-width
                    button: neither is why anybody is looking at this screen,
                    and stacking them would say otherwise. */}
                <View className="flex-row justify-center gap-2">
                    <Button variant="ghost" size="sm" onPress={onEditAddress}>
                        Popraw adres
                    </Button>

                    <Link href="/login" asChild>
                        <Button variant="ghost" size="sm">
                            Wróć do logowania
                        </Button>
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

    if (registeredEmail) {
        return (
            <VerificationPending
                email={registeredEmail}
                // The form is still mounted behind this state, so going back
                // costs nothing: every value is where it was left.
                onEditAddress={() => setRegisteredEmail(null)}
            />
        );
    }

    // The button sits at the end of a long scroll, so a rejected submit has to
    // say something next to the button too: the field messages are a screenful
    // above and nothing else would move.
    const hasFieldErrors = Object.keys(errors).length > 0;

    return (
        <Screen>
            <KeyboardAvoiding className="flex-1">
                <ScrollView
                    contentContainerClassName="pb-10"
                    keyboardShouldPersistTaps="handled"
                >
                    <RegisterHeader control={control} />

                    <FormSection
                        title="Kto zakłada konto"
                        note="Te dane trafią do dokumentów kursu, więc podaj je tak jak w dowodzie."
                    >
                        {/* One answer, one row. Given name and surname are
                            never read apart, and side by side they cost one
                            line of the scroll instead of two. */}
                        <View className="flex-row gap-3">
                            <View className="flex-1">
                                <FormField
                                    control={control}
                                    name="firstName"
                                    label="Imię"
                                    error={errors.firstName?.message}
                                    placeholder="Jan"
                                    autoComplete="given-name"
                                />
                            </View>

                            <View className="flex-1">
                                <FormField
                                    control={control}
                                    name="lastName"
                                    label="Nazwisko"
                                    error={errors.lastName?.message}
                                    placeholder="Kowalski"
                                    autoComplete="family-name"
                                />
                            </View>
                        </View>

                        <FormField
                            control={control}
                            name="birthDate"
                            label="Data urodzenia"
                            error={errors.birthDate?.message}
                            placeholder="RRRR-MM-DD"
                            autoCapitalize="none"
                            keyboardType="numbers-and-punctuation"
                            maxLength={10}
                        />
                    </FormSection>

                    <FormSection
                        title="Kontakt"
                        note="Na adres e-mail wyślemy link potwierdzający. Bez niego logowanie nie zadziała."
                    >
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
                            name="phone"
                            label="Telefon"
                            error={errors.phone?.message}
                            placeholder="+48 600 100 200"
                            autoComplete="tel"
                            keyboardType="phone-pad"
                        />
                    </FormSection>

                    <FormSection
                        title="Hasło"
                        note="Minimum 10 znaków. Powtarzasz je, bo literówki w haśle nie widać."
                    >
                        <FormField
                            control={control}
                            name="password"
                            label="Hasło"
                            error={errors.password?.message}
                            secureTextEntry
                            autoCapitalize="none"
                            autoComplete="new-password"
                        />

                        <FormField
                            control={control}
                            name="confirmPassword"
                            label="Powtórz hasło"
                            error={errors.confirmPassword?.message}
                            secureTextEntry
                            autoCapitalize="none"
                            autoComplete="new-password"
                        />
                    </FormSection>

                    <FormSection
                        title="Zgody"
                        note="Wszystkie trzy są wymagane, bez nich konto nie powstanie."
                    >
                        {/* One quiet card, because three consents are one
                            decision and this is the block a reader has to be
                            able to find again. The hairlines are not
                            decoration: each document link sits under its own
                            consent, and without a separator "Przeczytaj
                            regulamin" reads as belonging to the checkbox
                            below it. */}
                        <Card weight="quiet" className="gap-3">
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

                            <View className="h-px bg-border" />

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

                            <View className="h-px bg-border" />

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
                        </Card>
                    </FormSection>

                    <View className="mt-8 gap-3 px-5">
                        {formError && (
                            <Text
                                className="text-dense text-destructive"
                                accessibilityRole="alert"
                            >
                                {formError}
                            </Text>
                        )}

                        {hasFieldErrors && (
                            <Text
                                className="text-dense text-destructive"
                                accessibilityRole="alert"
                            >
                                Sprawdź pola wyżej, przy każdym jest
                                wyjaśnienie.
                            </Text>
                        )}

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
            </KeyboardAvoiding>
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
