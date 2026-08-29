import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';

import { CircleAlert, MailCheck } from 'lucide-react-native';

import {
    Button,
    Heading,
    Screen,
    SessionLoading,
    SignTile,
    Text,
} from '@/components/ui';
import { ApiError } from '@/lib/api/client';
import { confirmEmailVerification } from '@/lib/auth/api';

type Outcome = 'pending' | 'confirmed' | 'failed';

/**
 * The address confirmed from inside the app (L26-MOB-A01).
 *
 * Reached by `drively://potwierdz-email/<uid>/<token>`, which is the same pair
 * the web page takes from its own path. The route group is invisible in the
 * address, so the link a person taps and the file that answers it read the
 * same.
 *
 * Confirming does not sign anybody in, and that is deliberate: the link
 * travelled through a mailbox, and a mailbox is not proof that whoever is
 * holding the phone owns the account. The screen therefore ends at the login,
 * one tap away, rather than pretending the journey is over.
 */
export default function ConfirmEmailScreen() {
    const { uid, token } = useLocalSearchParams<{
        uid: string;
        token: string;
    }>();
    const [outcome, setOutcome] = useState<Outcome>('pending');
    const [message, setMessage] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;

        const confirm = async () => {
            try {
                await confirmEmailVerification(uid, token);
                if (!cancelled) setOutcome('confirmed');
            } catch (error) {
                if (cancelled) return;
                setMessage(
                    error instanceof ApiError
                        ? error.message
                        : 'Nie udało się potwierdzić adresu. Spróbuj ponownie.',
                );
                setOutcome('failed');
            }
        };

        void confirm();

        return () => {
            cancelled = true;
        };
    }, [uid, token]);

    if (outcome === 'pending') return <SessionLoading />;

    const confirmed = outcome === 'confirmed';

    return (
        <Screen>
            <View className="flex-1 justify-center gap-8 px-6">
                <View className="gap-3">
                    <SignTile
                        icon={confirmed ? MailCheck : CircleAlert}
                        variant="solid"
                        size="lg"
                    />
                    <Heading className="text-display">
                        {confirmed
                            ? 'Adres potwierdzony'
                            : 'Link nie zadziałał'}
                    </Heading>
                    <Text className="text-muted-foreground">
                        {confirmed
                            ? 'Konto jest odblokowane. Zaloguj się, żeby zacząć.'
                            : (message ??
                              'Link potwierdzający jest nieprawidłowy albo wygasł.')}
                    </Text>

                    {confirmed ? null : (
                        // Not a link back to registration: this person already
                        // has an account. Signing in tells them the address is
                        // still unconfirmed and offers a fresh link there.
                        <Text className="text-dense text-muted-foreground">
                            Zaloguj się, a poprosimy o nowy link.
                        </Text>
                    )}
                </View>

                <Link href="/login" asChild>
                    <Button>Zaloguj się</Button>
                </Link>
            </View>
        </Screen>
    );
}
