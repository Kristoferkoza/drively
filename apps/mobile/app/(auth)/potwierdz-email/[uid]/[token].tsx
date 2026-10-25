import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';

import {
    Badge,
    Button,
    Heading,
    Plate,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { ApiError, NetworkError } from '@/lib/api/client';
import { refusalText } from '@/lib/api/errorBody';
import { confirmEmailVerification } from '@/lib/auth/api';
import { BRAND_NAME } from '@/lib/brand';
import { authRoutes } from '@/lib/routes';

type Outcome = 'pending' | 'confirmed' | 'rejected' | 'unreachable';

/** Confirming does not sign anybody in: the link travelled through a mailbox, which proves nothing. */
export default function ConfirmEmailScreen() {
    const { uid, token } = useLocalSearchParams<{
        uid: string;
        token: string;
    }>();
    const [attempt, setAttempt] = useState(0);
    const [outcome, setOutcome] = useState<Outcome>('pending');
    const [reason, setReason] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;

        const confirm = async () => {
            try {
                await confirmEmailVerification(uid, token);
                if (!cancelled) setOutcome('confirmed');
            } catch (error) {
                if (cancelled) return;
                // A refusal without a sentence leaves the screen's own line about the link.
                setReason(
                    error instanceof NetworkError
                        ? error.message
                        : error instanceof ApiError
                          ? refusalText(error)
                          : null,
                );
                // A request that never reached the server says nothing about the
                // link: reporting it as expired blamed the message for the phone
                // being offline.
                setOutcome(
                    error instanceof NetworkError ? 'unreachable' : 'rejected',
                );
            }
        };

        void confirm();

        return () => {
            cancelled = true;
        };
    }, [uid, token, attempt]);

    // Re-runs the same pair. Only the unreachable answer offers it: a link the
    // server has already refused stays refused however many times it is sent.
    const retry = useCallback(() => {
        setReason(null);
        setOutcome('pending');
        setAttempt((count) => count + 1);
    }, []);

    if (outcome === 'pending') return <Checking />;
    if (outcome === 'confirmed') return <Confirmed />;
    if (outcome === 'unreachable') {
        return <Unreachable reason={reason} onRetry={retry} />;
    }
    return <Rejected reason={reason} />;
}

/** The address is not named, because it is not known here: the endpoint answers 204 with no body. */
function Confirmed() {
    return (
        <Screen>
            <ScreenHeader
                plate="L"
                eyebrow={BRAND_NAME}
                title="Adres potwierdzony"
            />

            <View className="flex-1 justify-between px-5 pb-6 pt-6">
                <View className="gap-2">
                    <Text>Konto jest odblokowane.</Text>
                    <Text className="text-dense text-muted-foreground">
                        Dla bezpieczeństwa nie logujemy Cię automatycznie: link
                        przyszedł pocztą, a to nie dowód, kto trzyma telefon.
                    </Text>
                </View>

                <Link href={authRoutes.login.format()} asChild>
                    <Button size="lg">Zaloguj się</Button>
                </Link>
            </View>
        </Screen>
    );
}

/** The wait, named: this is a link tapped in a mail client, so an anonymous spinner says nothing. */
function Checking() {
    return (
        <Column>
            <Heading>Sprawdzamy link</Heading>
            <View className="flex-row items-center gap-3">
                <ActivityIndicator
                    accessibilityRole="progressbar"
                    accessibilityLabel="Sprawdzamy link"
                />
                <Text className="text-muted-foreground">
                    Za chwilę powiemy, czy zadziałał.
                </Text>
            </View>
        </Column>
    );
}

/** The server read the pair and refused it. */
function Rejected({ reason }: { reason: string | null }) {
    return (
        <Column
            action={
                // Still the login: an unconfirmed account is offered a fresh link
                // there. Registration would be the wrong door, the address is
                // already taken by this person's own account.
                <Link href={authRoutes.login.format()} asChild>
                    <Button size="lg">Zaloguj się po nowy link</Button>
                </Link>
            }
        >
            <View className="gap-2">
                {/* The badge, not a red tile: the state is said in a word and
                    in a glyph as well as in a colour. */}
                <Badge variant="destructive">Link nieważny</Badge>
                <Heading>Ten link już nie działa</Heading>
            </View>

            <View className="gap-2">
                {/* The backend's own sentence, at full strength. It used to be
                    the muted line under the heading, quieter than the advice
                    stacked below it. */}
                <Text>
                    {reason ??
                        'Link potwierdzający jest nieprawidłowy albo wygasł.'}
                </Text>
                <Text className="text-dense text-muted-foreground">
                    Konto nie znika razem z linkiem, brakuje mu tylko
                    potwierdzenia adresu.
                </Text>
            </View>
        </Column>
    );
}

/** The request never arrived, so nobody has judged the link yet. */
function Unreachable({
    reason,
    onRetry,
}: {
    reason: string | null;
    onRetry: () => void;
}) {
    return (
        <Column
            action={
                <View className="gap-2">
                    <Button size="lg" onPress={onRetry}>
                        Sprawdź link jeszcze raz
                    </Button>
                    {/* A deep link can be the entire navigation stack, so this
                        screen has no back arrow: without a second way out, a
                        retry that keeps failing traps the reader here. */}
                    <Link href={authRoutes.login.format()} asChild>
                        <Button variant="ghost">Przejdź do logowania</Button>
                    </Link>
                </View>
            }
        >
            <View className="gap-2">
                <Badge variant="warning">Brak połączenia</Badge>
                <Heading>Nie udało się sprawdzić linku</Heading>
            </View>

            <View className="gap-2">
                <Text>{reason ?? 'Nie udało się połączyć.'}</Text>
                <Text className="text-dense text-muted-foreground">
                    Sam link jest najprawdopodobniej w porządku: zapytanie nie
                    dotarło, więc nikt go jeszcze nie sprawdził.
                </Text>
            </View>
        </Column>
    );
}

/** The mark comes first: this screen opens from a mail client and the reader has landed blind. */
function Column({
    children,
    action,
}: {
    children: ReactNode;
    action?: ReactNode;
}) {
    return (
        <Screen>
            <View className="flex-1 px-5 pb-6 pt-6">
                <View className="flex-row items-center gap-3">
                    <Plate sign="L" tone="brand" />
                    <Heading className="text-section">{BRAND_NAME}</Heading>
                </View>

                <View className="mt-8 flex-1 gap-4">{children}</View>

                {action}
            </View>
        </Screen>
    );
}
