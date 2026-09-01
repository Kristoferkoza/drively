import { useState } from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';

import { useQuery } from '@tanstack/react-query';

import {
    Button,
    Field,
    Group,
    Input,
    KeyboardAvoiding,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { fetchMe } from '@/features/account/api';
import {
    DELETE_ACCOUNT_CONFIRM_PHRASE,
    deleteAccount,
} from '@/features/account/security';
import { apiErrorMessage } from '@/lib/api/errorMessage';
import { useSession } from '@/lib/auth/session';
import { getTokens } from '@/lib/auth/storage';
import { cn } from '@/lib/cn';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * What erasure does, the verdict first and the reason under it.
 *
 * Every line is checked against `anonymize_user`
 * (`apps/backend/apps/users/services/anonymization.py`), because this is the
 * one screen whose wording a regulator, Apple's account-deletion FAQ and
 * Google Play's data-deletion requirement all read literally.
 *
 * That service rewrites the `User` row, anonymises the review snapshots,
 * deletes the linked social identities and removes the avatar file. It touches
 * no course, lesson, payment or document: `_snapshot_identity` copies the name
 * and the birth date ONTO the enrollment precisely so the school's course
 * register survives the erasure. So the first line says the access is lost and
 * never that the records disappear, and the second keeps the retention notice
 * as wide as the retention actually is.
 */
const CONSEQUENCES = [
    {
        verdict: 'Tracisz dostęp do kursów, jazd i dokumentów',
        reason: 'Nie otworzysz ich w aplikacji, także z nowego konta.',
    },
    {
        verdict: 'Szkoła zachowa dane wymagane przepisami o prowadzeniu kursu',
        // The snapshot copies get_user_display_name onto the enrollment
        // (users/services/anonymization.py), which is the full name and falls
        // back to the real e-mail address when the account has no name. Saying
        // only 'imię' understated it, on the one screen where what the school
        // keeps has to be stated exactly.
        reason: 'Imię i nazwisko oraz data urodzenia zostają przy zapisie na kurs, a gdy konto nie ma nazwiska, zostaje adres e-mail. Jazdy, płatności i dokumentacja pozostają w rejestrze szkoły.',
    },
    {
        verdict: 'Nowe konto zaczyna od zera',
        reason: 'Tego samego adresu e-mail możesz użyć ponownie, ale historia do niego nie wróci.',
    },
];

/**
 * Account erasure.
 *
 * Deliberately not a dialog: the web puts it behind a modal, but on a phone a
 * modal that asks for a password and an exact phrase is a cramped form on top
 * of another form. It gets its own screen, reachable only from Security, and
 * the destructive button says what it does rather than "OK".
 *
 * The header names the account being erased, because somebody who has signed
 * in and out of two of them has no other way to tell which one this button
 * takes. It rides in the eyebrow rather than in the title: an address is as
 * long as it happens to be, and at title size a long one wraps to three lines
 * and makes the login the largest type on a screen about deletion.
 */
export default function DeleteAccountScreen() {
    const { signOut } = useSession();
    const [confirmation, setConfirmation] = useState('');
    const [password, setPassword] = useState('');
    const [formError, setFormError] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    // Switched off for the whole erasure and never switched back on: `signOut`
    // clears the query cache, and an observer still mounted would refetch
    // `['me']` with no token, throw `AuthError`, and sign the session out a
    // second time on the way to the login screen.
    const me = useQuery({
        queryKey: ['me'],
        queryFn: fetchMe,
        enabled: !isDeleting,
    });

    useAuthErrorSignOut(me.error);

    const phraseMatches = confirmation.trim() === DELETE_ACCOUNT_CONFIRM_PHRASE;

    const onDelete = async () => {
        setFormError(null);
        setIsDeleting(true);
        try {
            // The refresh token goes with the request so the backend can
            // blacklist this device's session as part of the same operation.
            const { refresh } = await getTokens();
            await deleteAccount({
                confirmation: confirmation.trim(),
                currentPassword: password,
                refresh: refresh ?? '',
            });
            await signOut();
        } catch (error) {
            // No `finally`: the success path leaves the screen in its deleting
            // state until the session ends and the layout replaces it. Only a
            // failure hands the form back.
            setFormError(
                apiErrorMessage(error, {
                    fallback:
                        'Nie udało się usunąć konta. Spróbuj ponownie później.',
                }),
            );
            setIsDeleting(false);
        }
    };

    return (
        <Screen scroll edges={['bottom']} className="pb-6">
            <Stack.Screen options={{ title: 'Usuń konto' }} />

            <ScreenHeader
                // No plate: an account has no short fact to carry on one, and
                // an initial cut out of an e-mail address is decoration.
                eyebrow={me.data?.email}
                title="Usunięcie konta"
            />

            <View className="gap-3 px-5 pt-5">
                {/* The lead, because it is the one thing reading further
                    cannot undo. Size and weight carry it, not colour: red is
                    kept for what has gone wrong and for the button that
                    destroys. */}
                <Text weight="bold" className="text-section">
                    Tej operacji nie cofniemy.
                </Text>

                {me.error && (
                    <>
                        <Text
                            className="text-dense text-destructive"
                            accessibilityRole="alert"
                        >
                            Nie udało się wczytać adresu tego konta, więc ekran
                            nie pokazuje, które konto usuwasz.
                        </Text>
                        <Button
                            variant="outline"
                            size="sm"
                            className="self-start"
                            onPress={() => void me.refetch()}
                        >
                            Spróbuj ponownie
                        </Button>
                    </>
                )}
            </View>

            <Group title="Zanim usuniesz konto">
                {CONSEQUENCES.map(({ verdict, reason }, index) => (
                    <View
                        key={verdict}
                        className={cn(
                            'gap-0.5 px-5 py-3',
                            index < CONSEQUENCES.length - 1 &&
                                'border-b border-border',
                        )}
                    >
                        <Text weight="bold" className="text-dense">
                            {verdict}
                        </Text>
                        <Text className="text-caption text-muted-foreground">
                            {reason}
                        </Text>
                    </View>
                ))}
            </Group>

            <KeyboardAvoiding className="gap-4 px-5 pt-6">
                <Field
                    label={`Wpisz „${DELETE_ACCOUNT_CONFIRM_PHRASE}”, aby potwierdzić`}
                >
                    <Input
                        value={confirmation}
                        onChangeText={setConfirmation}
                        autoCapitalize="characters"
                        autoCorrect={false}
                        editable={!isDeleting}
                        // The label above is a plain Text, so a screen reader
                        // reads this instead of it. The phrase travels with it,
                        // or the one word that unlocks the button is announced
                        // nowhere at all.
                        accessibilityLabel={`Potwierdzenie usunięcia konta, wpisz „${DELETE_ACCOUNT_CONFIRM_PHRASE}”`}
                    />
                </Field>

                <Field label="Obecne hasło">
                    <Input
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry
                        autoCapitalize="none"
                        autoComplete="current-password"
                        editable={!isDeleting}
                        accessibilityLabel="Obecne hasło"
                    />
                    {/* Inside the field, six pixels under the input: this is
                        the answer to "my password does not work", so it belongs
                        where the question gets asked. */}
                    <Text className="text-caption text-muted-foreground">
                        Konto założone przez Google albo Facebooka nie ma hasła,
                        zostaw to pole puste.
                    </Text>
                </Field>

                {formError && (
                    <Text
                        className="text-dense text-destructive"
                        accessibilityRole="alert"
                    >
                        {formError}
                    </Text>
                )}

                <Button
                    variant="destructive"
                    onPress={() => void onDelete()}
                    loading={isDeleting}
                    disabled={!phraseMatches}
                    accessibilityHint={
                        phraseMatches
                            ? undefined
                            : `Najpierw wpisz „${DELETE_ACCOUNT_CONFIRM_PHRASE}” w polu potwierdzenia.`
                    }
                >
                    Usuń konto na zawsze
                </Button>

                {!phraseMatches && (
                    // A disabled button with no reason is a dead end, and the
                    // hint above reaches a screen reader only.
                    <Text className="text-caption text-muted-foreground">
                        Przycisk odblokuje się po wpisaniu potwierdzenia.
                    </Text>
                )}
            </KeyboardAvoiding>
        </Screen>
    );
}
