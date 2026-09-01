import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch, type Control } from 'react-hook-form';

import {
    Button,
    FormField,
    Group,
    Heading,
    KeyboardAvoiding,
    Label,
    Row,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { ApiError } from '@/lib/api/client';
import { confirmPasswordReset } from '@/lib/auth/api';
import {
    passwordResetConfirmSchema,
    type PasswordResetConfirmValues,
} from '@/lib/auth/schemas';

/**
 * The length `passwordResetConfirmSchema` enforces, named here so the screen
 * can state it out loud. The schema is still the only thing that rejects a
 * password: this constant is a caption, not a second gate. The schema does not
 * export the number, so if the rule moves it moves in both files.
 */
const MIN_PASSWORD_LENGTH = 10;

/**
 * The two rules of this form, standing still while somebody types against them.
 *
 * Until now the only statement of the length rule was a placeholder, so it
 * disappeared at the first keystroke and came back as a rejected submit. Two
 * rules are short enough to stay on screen permanently, and a person typing
 * into fields they cannot read needs them more than most.
 *
 * `useWatch` lives here rather than in the screen on purpose: in the screen
 * every keystroke would re-render both inputs, here it re-renders two rows.
 */
function PasswordRequirements({
    control,
}: {
    control: Control<PasswordResetConfirmValues>;
}) {
    const values = useWatch({ control });
    const password = values.newPassword ?? '';
    const repeated = values.confirmPassword ?? '';

    const tooShort =
        password.length > 0 && password.length < MIN_PASSWORD_LENGTH;
    const repeatEmpty = repeated.length === 0;
    const mismatch = !repeatEmpty && repeated !== password;

    return (
        <Group title="Wymagania">
            <Row
                label={`Minimum ${MIN_PASSWORD_LENGTH} znaków`}
                // Counted, not scolded: an empty field is not yet a mistake, so
                // it reads 0 z 10 in the ordinary colour and turns red only
                // once there is something too short to accept.
                hint={tooShort ? 'za krótkie' : undefined}
                value={
                    password.length >= MIN_PASSWORD_LENGTH
                        ? 'Spełnione'
                        : `${password.length} z ${MIN_PASSWORD_LENGTH}`
                }
                danger={tooShort}
                testID="requirement-length"
            />
            <Row
                label="Oba pola takie same"
                value={repeatEmpty ? 'Brak' : mismatch ? 'Różne' : 'Zgodne'}
                danger={mismatch}
                last
                testID="requirement-repeat"
            />
        </Group>
    );
}

/**
 * Setting a new password from the link in the message (L26-MOB-A02).
 *
 * The same mechanism as confirming an address: `drively://reset-hasla/<uid>/<token>`
 * lands here, and the pair travels straight to the backend, which is the only
 * place that can tell whether it is still valid.
 *
 * The three states are three different situations, so they are drawn with three
 * different weights rather than as one centred template wearing three icons.
 * The form and the confirmation carry the plate, because they are the product
 * working. The dead link carries no brand mark at all: a red edge and the
 * sentence the backend sent.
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
                <ScreenHeader
                    plate="L"
                    eyebrow="Reset hasła"
                    title="Hasło ustawione"
                />

                {/* The one action sits at the bottom, where the thumb already
                    is, instead of under a paragraph in the middle of the
                    screen. Nothing else happens here, so nothing else needs
                    room. */}
                <View className="flex-1 justify-between px-5 pb-8 pt-6">
                    <Text className="text-muted-foreground">
                        Zaloguj się nowym hasłem. Stare już nie działa.
                    </Text>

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
                <View className="flex-1 px-5 pb-8 pt-6">
                    <View className="flex-1 justify-center">
                        <View className="flex-row gap-4">
                            {/* An edge instead of a tile. A failure announced
                                on the brand's own blue square says the opposite
                                of what happened, and an icon in a filled circle
                                is the look this app is walking away from
                                (DESIGN.md §5). The bar only reinforces: the
                                heading beside it says it in words. */}
                            <View
                                aria-hidden
                                className="w-1.5 self-stretch bg-destructive"
                            />

                            <View className="flex-1 gap-3">
                                <Label>Reset hasła</Label>
                                <Heading className="text-display">
                                    Link już nie działa
                                </Heading>
                                {/* Full contrast. This one sentence is the
                                    entire explanation of why the screen has no
                                    form on it, and it used to be the quietest
                                    text here. */}
                                <Text accessibilityRole="alert">
                                    {formError ??
                                        'Link resetowania hasła jest nieprawidłowy albo wygasł.'}
                                </Text>
                                <Text className="text-dense text-muted-foreground">
                                    Poproś o nowy, a wrócisz tutaj i ustawisz
                                    hasło.
                                </Text>
                            </View>
                        </View>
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
            <KeyboardAvoiding className="flex-1">
                {/* Scrolled, not centred. Two fields, two rules and a button
                    fit on a large phone and stop fitting on a small one with
                    the keyboard up, and what goes missing there is the
                    button. */}
                <ScrollView
                    contentContainerClassName="pb-10"
                    keyboardShouldPersistTaps="handled"
                >
                    <ScreenHeader
                        plate="L"
                        eyebrow="Reset hasła"
                        title="Ustaw nowe hasło"
                    />

                    <Text className="px-5 pt-6 text-dense text-muted-foreground">
                        Po zapisaniu stare hasło przestaje działać, a do
                        aplikacji wchodzisz nowym.
                    </Text>

                    <View className="gap-4 px-5 pt-5">
                        <FormField
                            control={control}
                            name="newPassword"
                            label="Nowe hasło"
                            error={errors.newPassword?.message}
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
                    </View>

                    <PasswordRequirements control={control} />

                    <View className="mt-6 gap-3 px-5">
                        {formError && (
                            <Text
                                className="text-dense text-destructive"
                                accessibilityRole="alert"
                            >
                                {formError}
                            </Text>
                        )}

                        <Button
                            onPress={handleSubmit(onSubmit)}
                            loading={isSubmitting}
                        >
                            Ustaw hasło
                        </Button>

                        {/* The only way off a screen opened from a mailbox: the
                            auth stack draws no header, so without this the
                            person who remembered their password halfway
                            through has to kill the app. */}
                        <Link href="/login" asChild>
                            <Button variant="ghost">Wróć do logowania</Button>
                        </Link>
                    </View>
                </ScrollView>
            </KeyboardAvoiding>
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
