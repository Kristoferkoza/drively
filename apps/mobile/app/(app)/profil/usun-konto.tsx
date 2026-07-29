import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { Stack } from 'expo-router';

import { TriangleAlert } from 'lucide-react-native';

import { Button, Card, Field, Input, Screen, Text } from '@/components/ui';
import {
    DELETE_ACCOUNT_CONFIRM_PHRASE,
    deleteAccount,
} from '@/features/account/security';
import { ApiError } from '@/lib/api/client';
import { useSession } from '@/lib/auth/session';
import { getTokens } from '@/lib/auth/storage';
import { useThemeColors } from '@/theme/useThemeColors';

const CONSEQUENCES = [
    'Stracisz dostęp do kursów, jazd i dokumentów.',
    'Szkoła zachowa dane wymagane przepisami o prowadzeniu kursu.',
    'Tej operacji nie cofniemy — nowe konto zaczyna od zera.',
];

/**
 * Account deactivation.
 *
 * Deliberately not a dialog: the web puts it behind a modal, but on a phone a
 * modal that asks for a password and an exact phrase is a cramped form on top
 * of another form. It gets its own screen, reachable only from Security, and
 * the destructive button says what it does rather than "OK".
 */
export default function DeleteAccountScreen() {
    const { signOut } = useSession();
    const colors = useThemeColors();
    const [confirmation, setConfirmation] = useState('');
    const [password, setPassword] = useState('');
    const [formError, setFormError] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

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
            setFormError(
                error instanceof ApiError
                    ? error.message
                    : 'Nie udało się usunąć konta. Spróbuj ponownie później.',
            );
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <Screen scroll className="gap-6 p-6" edges={['bottom']}>
            <Stack.Screen
                options={{ headerShown: true, title: 'Usuń konto' }}
            />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                className="gap-6"
            >
                <Card className="gap-3 border-destructive">
                    <View className="flex-row items-center gap-2">
                        <TriangleAlert size={20} color={colors.destructive} />
                        <Text weight="bold">Zanim usuniesz konto</Text>
                    </View>
                    {CONSEQUENCES.map((line) => (
                        <Text
                            key={line}
                            className="text-sm text-muted-foreground"
                        >
                            {line}
                        </Text>
                    ))}
                </Card>

                <Field
                    label={`Wpisz „${DELETE_ACCOUNT_CONFIRM_PHRASE}", aby potwierdzić`}
                >
                    <Input
                        value={confirmation}
                        onChangeText={setConfirmation}
                        autoCapitalize="characters"
                        autoCorrect={false}
                        placeholder={DELETE_ACCOUNT_CONFIRM_PHRASE}
                        accessibilityLabel="Potwierdzenie usunięcia konta"
                    />
                </Field>

                <Field label="Obecne hasło">
                    <Input
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry
                        autoCapitalize="none"
                        autoComplete="current-password"
                        accessibilityLabel="Obecne hasło"
                    />
                </Field>
                <Text className="text-sm text-muted-foreground">
                    Konto założone przez Google albo Facebooka nie ma hasła —
                    zostaw to pole puste.
                </Text>

                {formError ? (
                    <Text
                        className="text-sm text-destructive"
                        accessibilityRole="alert"
                    >
                        {formError}
                    </Text>
                ) : null}

                <Button
                    variant="destructive"
                    onPress={() => void onDelete()}
                    loading={isDeleting}
                    disabled={!phraseMatches}
                >
                    Usuń konto na zawsze
                </Button>
            </KeyboardAvoidingView>
        </Screen>
    );
}
