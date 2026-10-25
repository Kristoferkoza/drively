import { useState } from 'react';
import { View } from 'react-native';

import {
    Button,
    Card,
    FormError,
    Label,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { apiErrorMessage } from '@/lib/api/errorMessage';
import { requestEmailVerification } from '@/lib/auth/api';

import { EmailSentActions } from './EmailSentActions';

/** A state rather than a toast: nothing else can happen until somebody opens their inbox. */
export function VerificationPending({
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
                apiErrorMessage(caught, {
                    fallback:
                        'Nie udało się wysłać linku potwierdzającego. Spróbuj ponownie.',
                }),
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

                {error && <FormError>{error}</FormError>}

                <Button
                    variant="outline"
                    onPress={() => void resend()}
                    loading={resending}
                >
                    Wyślij link jeszcze raz
                </Button>

                <EmailSentActions onEditAddress={onEditAddress} />
            </View>
        </Screen>
    );
}
