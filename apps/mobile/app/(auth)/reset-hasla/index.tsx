import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Link } from 'expo-router';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import {
    Button,
    Card,
    FormField,
    Group,
    KeyboardAvoiding,
    Label,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { ApiError } from '@/lib/api/client';
import { requestPasswordReset } from '@/lib/auth/api';
import {
    passwordResetRequestSchema,
    type PasswordResetRequestValues,
} from '@/lib/auth/schemas';
import { BRAND_NAME } from '@/lib/brand';
import { cn } from '@/lib/cn';

/** One step of the itinerary, numbered because the order is the point. */
function Step({
    index,
    text,
    last = false,
}: {
    index: string;
    text: string;
    last?: boolean;
}) {
    return (
        <View
            className={cn(
                'flex-row items-start gap-3 px-5 py-3',
                !last && 'border-b border-border',
            )}
        >
            {/* Grey, not accent: the numeral is structure, and colour on this
                screen is kept for the one thing that can be wrong, which is the
                address above it. */}
            <Text
                weight="bold"
                className="text-dense text-muted-foreground"
                style={{ fontVariant: ['tabular-nums'] }}
            >
                {index}
            </Text>
            <Text className="flex-1 text-dense">{text}</Text>
        </View>
    );
}

/**
 * The request went out (L26-MOB-A02).
 *
 * A state of its own rather than a paragraph swapped under the same heading:
 * the screen used to keep asking "Nie pamiętasz hasła?" above the confirmation,
 * so its title went on posing a question the screen had just answered.
 *
 * The address is the object of this state and gets the screen's one card, the
 * marker on its edge and the largest type here. The wording stays deliberately
 * vague about whether an account exists, which leaves the reader exactly one
 * fact worth checking, the address they typed, and that fact used to be the
 * only one the screen withheld.
 */
function ResetLinkSent({
    email,
    onEditAddress,
}: {
    email: string;
    /** Back to the form with the address still typed in it. */
    onEditAddress: () => void;
}) {
    return (
        <Screen scroll className="pb-10">
            <ScreenHeader
                plate="L"
                eyebrow={BRAND_NAME}
                title="Sprawdź pocztę"
            />

            <View className="px-5 pt-6">
                <Card weight="hero" marker className="gap-1.5">
                    <Label>Adres, który podałeś</Label>
                    {/* Selectable and never truncated: an address a reader
                        cannot check letter by letter does not do the job this
                        state exists for. Shown the way the request went out,
                        trimmed and lowercased. */}
                    <Text weight="bold" className="text-section" selectable>
                        {email}
                    </Text>
                    <Text className="text-dense text-muted-foreground">
                        Jeśli jest przy nim konto, wiadomość z linkiem już do
                        niego leci.
                    </Text>
                </Card>
            </View>

            <Group title="Co dalej">
                <Step
                    index="1"
                    text="Otwórz wiadomość na tym telefonie i kliknij link."
                />
                <Step
                    index="2"
                    text="Ustaw nowe hasło, a potem zaloguj się nim w aplikacji."
                    last
                />
            </Group>

            <View className="mt-5 gap-3 px-5">
                <Text className="text-caption text-muted-foreground">
                    Nie ma wiadomości? Zajrzyj do spamu. Jeśli w adresie jest
                    literówka, popraw go i wyślij jeszcze raz.
                </Text>

                {/* Two peers side by side rather than a full-width button:
                    after the send there is no action here worth shouting
                    about, because the next one happens in a mailbox. */}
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

/**
 * Asking for a reset link from the phone (L26-MOB-A02).
 *
 * Two questions, so two states: before sending, the only one that matters is
 * which address; after sending, where to look for the message. The form stays
 * mounted behind the confirmation, so going back to it costs nothing.
 *
 * The confirmation says the same thing whether or not the address has an
 * account, because the backend answers that way and a screen that knew more
 * would turn this form into a way of checking who is registered here.
 */
export default function PasswordResetRequestScreen() {
    // The address the request actually carried, normalised the way the API
    // normalises it, and at the same time the flag that it went out. One piece
    // of state for both, because a confirmation without the address is the old
    // screen again.
    const [sentTo, setSentTo] = useState<string | null>(null);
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
            setSentTo(email.trim().toLowerCase());
        } catch (error) {
            setFormError(
                error instanceof ApiError
                    ? error.message
                    : 'Nie udało się wysłać wiadomości. Spróbuj ponownie.',
            );
        }
    };

    if (sentTo) {
        return (
            <ResetLinkSent
                email={sentTo}
                onEditAddress={() => setSentTo(null)}
            />
        );
    }

    return (
        <Screen>
            <KeyboardAvoiding className="flex-1">
                {/* A scroller by construction rather than by luck: the old
                    screen centred everything in a fixed-height column, so on a
                    short device the keyboard covered the button it exists
                    for. */}
                <ScrollView
                    contentContainerClassName="pb-10"
                    keyboardShouldPersistTaps="handled"
                >
                    <ScreenHeader
                        // The trade's own letter, the mark the login screen
                        // carries as its logo. Never an initial.
                        plate="L"
                        eyebrow={BRAND_NAME}
                        title="Odzyskaj dostęp"
                    />

                    <View className="gap-4 px-5 pt-6">
                        <Text className="text-muted-foreground">
                            Podaj adres, na który założono konto. Wyślemy na
                            niego link do ustawienia nowego hasła.
                        </Text>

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
                            Wyślij link
                        </Button>

                        <View className="flex-row justify-center">
                            <Link href="/login" asChild>
                                <Button variant="ghost" size="sm">
                                    Wróć do logowania
                                </Button>
                            </Link>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoiding>
        </Screen>
    );
}
