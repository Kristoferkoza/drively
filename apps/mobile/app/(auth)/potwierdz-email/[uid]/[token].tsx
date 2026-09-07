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
import { confirmEmailVerification } from '@/lib/auth/api';
import { BRAND_NAME } from '@/lib/brand';

type Outcome = 'pending' | 'confirmed' | 'rejected' | 'unreachable';

/**
 * The address confirmed from inside the app (L26-MOB-A01).
 *
 * Reached by `drively://potwierdz-email/<uid>/<token>`, which is the same pair
 * the web page takes from its own path. The route group is invisible in the
 * address, so the link a person taps and the file that answers it read the
 * same.
 *
 * One question is asked here, "did the link work", and it has four answers
 * built as four screens rather than as one screen with ternaries in it. A
 * confirmation is an arrival, so it gets the app's own blue header; a refused
 * link gets a plain column with the reason at full strength and one way out.
 * The two can never be mistaken for each other at a glance.
 *
 * Confirming does not sign anybody in, and that is deliberate: the link
 * travelled through a mailbox, and a mailbox is not proof that whoever is
 * holding the phone owns the account. Every answer therefore ends at the
 * login, one tap away.
 */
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
                setReason(error instanceof ApiError ? error.message : null);
                // A request that never reached the server says nothing about
                // the link. Reporting it as expired blamed the message for the
                // phone being offline, and offered the one action that cannot
                // help.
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

/**
 * The one answer that deserves the header: the account is open, and the plate
 * is the sign every screen behind the login carries. Which address was
 * confirmed is not named, because it is not known here: the endpoint answers
 * 204 with no body and `uid` is an opaque base64 primary key, so any address
 * printed on this screen would be a guess.
 */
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

                <Link href="/login" asChild>
                    <Button size="lg">Zaloguj się</Button>
                </Link>
            </View>
        </Screen>
    );
}

/**
 * The wait, named. This is a link somebody tapped in a mail client, so an
 * anonymous spinner is the app refusing to say what it is doing with it.
 */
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
                // Still the login, and now the label says what going there
                // achieves: an account whose address is unconfirmed is offered
                // a fresh link on that screen. Registration would be the wrong
                // door, the address is already taken by this person's own
                // account.
                <Link href="/login" asChild>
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
                    <Link href="/login" asChild>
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
                <Text>{reason ?? 'Nie udało się połączyć z serwerem.'}</Text>
                <Text className="text-dense text-muted-foreground">
                    Sam link jest najprawdopodobniej w porządku: nie dotarliśmy
                    do serwera, więc nikt go jeszcze nie sprawdził.
                </Text>
            </View>
        </Column>
    );
}

/**
 * The column the three answers that are not a celebration share: the app's
 * mark first, because this screen opens from a mail client and the reader has
 * to see where they landed, then what happened, then the way out at the
 * bottom, where the thumb already is.
 */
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
