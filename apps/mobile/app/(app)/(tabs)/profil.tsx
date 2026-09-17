import { Linking, Pressable, View } from 'react-native';
import { router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import {
    Bell,
    ExternalLink,
    LifeBuoy,
    PackageOpen,
    Receipt,
    ShieldCheck,
    UserRound,
} from 'lucide-react-native';

import {
    Button,
    Group,
    NavRow,
    QueryState,
    Screen,
    ScreenHeader,
    SegmentedControl,
    Text,
} from '@/components/ui';
import { fetchMe } from '@/features/account/api';
import { LEGAL_DOCUMENT_LINKS } from '@/features/account/legal';
import { useSession } from '@/lib/auth/session';
import { cn } from '@/lib/cn';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { profileRoutes } from '@/lib/routes';
import { useThemePreference } from '@/theme/ThemeProvider';
import { type ThemePreference } from '@/theme/themePreference';
import { useThemeColors } from '@/theme/useThemeColors';

/** No card at all: nothing here is an object or a decision, and a card would group nothing. */
export default function ProfileScreen() {
    const { signOut } = useSession();
    const { preference, setPreference } = useThemePreference();
    const {
        data: user,
        isLoading,
        error,
        refetch,
    } = useQuery({ queryKey: keys.me.all, queryFn: fetchMe });

    useAuthErrorSignOut(error);

    const fullName = user
        ? [user.firstName, user.lastName].filter(Boolean).join(' ')
        : '';

    return (
        <Screen scroll edges={['top']} className="pb-10" onRefresh={refetch}>
            <ScreenHeader
                // No plate. An account has no licence category, and an initial
                // cut out of a name is a decorative letter on a sign that is
                // supposed to carry a fact.
                eyebrow={user ? 'Twoje konto' : undefined}
                // The person is the object of this screen, so the name is the
                // title. An account that never set one puts the address here
                // instead of in the stat below, so no string is printed twice.
                title={fullName || user?.email || 'Twoje konto'}
                // One stat, and only when it is not already the title. Verification
                // cannot vary here: sign-in is refused while an address is
                // unconfirmed and the address is read-only afterwards.
                stats={
                    user && fullName
                        ? [{ label: 'E-mail', value: user.email }]
                        : []
                }
            />

            {/* The header degrades on its own and no row below needs the
                account, so what is left for the query gate is the wait and the
                failure. Both keep their retry; the failure now says the settings
                under it still work, instead of leaving a red paragraph standing
                where a header should be. */}
            <View className="px-5">
                <QueryState
                    isLoading={isLoading}
                    isError={!!error}
                    onRetry={refetch}
                    loadingLabel="Wczytuję dane konta"
                    errorText={ACCOUNT_LOAD_ERROR}
                >
                    {null}
                </QueryState>
            </View>

            {/* Grouped by what the rows are about, not by the order they were
                written in. Security used to sit last, below packages and
                invoices, which filed "delete my account" under purchases. */}
            <Group title="Konto">
                <NavRow
                    icon={UserRound}
                    label="Dane"
                    description="Imię, nazwisko, telefon i data urodzenia"
                    onPress={() => router.push(profileRoutes.data.format())}
                />
                <NavRow
                    icon={Bell}
                    label="Powiadomienia"
                    description="Kanały i tematy, o których informujemy"
                    onPress={() =>
                        router.push(profileRoutes.preferences.format())
                    }
                />
                <NavRow
                    icon={ShieldCheck}
                    label="Bezpieczeństwo"
                    description="Hasło, historia logowań i usunięcie konta"
                    onPress={() => router.push(profileRoutes.security.format())}
                    last
                />
            </Group>

            <Group title="Zakupy">
                <NavRow
                    icon={PackageOpen}
                    label="Usługi i godziny"
                    description="Wykupione pakiety godzin i usługi dodatkowe"
                    onPress={() => router.push(profileRoutes.services.format())}
                />
                <NavRow
                    icon={Receipt}
                    label="Płatności"
                    description="Historia, dokumenty sprzedaży i subskrypcje"
                    onPress={() => router.push(profileRoutes.payments.format())}
                    last
                />
            </Group>

            <Group title="Wygląd">
                {/* The padding lives here rather than on a row, because a 44 px
                    control is taller than a label and value pair and the group
                    title already names the question. */}
                <View className="px-5 py-4">
                    <SegmentedControl
                        options={THEME_OPTIONS}
                        value={preference}
                        onChange={setPreference}
                    />
                </View>
            </Group>

            <Group title="Pomoc">
                <NavRow
                    icon={LifeBuoy}
                    label="Zgłoś problem"
                    description="Opisz, co się nie udało, odezwiemy się"
                    onPress={() =>
                        router.push(profileRoutes.reportProblem.format())
                    }
                    last
                />
            </Group>

            <Group title="Informacje prawne">
                {LEGAL_DOCUMENT_LINKS.map((document, index) => (
                    <DocumentRow
                        key={document.key}
                        label={LEGAL_DOCUMENT_LABELS[document.key]}
                        url={document.url}
                        last={index === LEGAL_DOCUMENT_LINKS.length - 1}
                    />
                ))}
            </Group>

            {/* Set apart from the rows, because it is the only thing here that
                ends the session rather than opening something. */}
            <View className="mt-8 px-5">
                <Button variant="outline" onPress={() => void signOut()}>
                    Wyloguj się
                </Button>
            </View>
        </Screen>
    );
}

const ACCOUNT_LOAD_ERROR =
    'Nie udało się wczytać danych konta. Ustawienia poniżej działają mimo to.';

// `legal.ts` keeps the titles lowercase for mid-sentence use ("Akceptuję
// regulamin..."); a settings row needs its own capitalized label.
const LEGAL_DOCUMENT_LABELS: Record<string, string> = {
    terms: 'Regulamin',
    privacy: 'Polityka prywatności',
};

// Three answers to one question, so they travel as one control. The hand-rolled
// copy this replaces used equal thirds and three button roles, so a screen reader
// announced three buttons instead of one choice.
const THEME_OPTIONS: readonly { value: ThemePreference; label: string }[] = [
    { value: 'light', label: 'Jasny' },
    { value: 'dark', label: 'Ciemny' },
    { value: 'system', label: 'System' },
];

/** A chevron promises a screen this app pushes; these two hand the reader to the browser. */
function DocumentRow({
    label,
    url,
    last = false,
}: {
    label: string;
    url: string;
    last?: boolean;
}) {
    const colors = useThemeColors();

    return (
        <Pressable
            accessibilityRole="link"
            accessibilityLabel={label}
            onPress={() => void Linking.openURL(url)}
            className={cn(
                'min-h-[44px] flex-row items-center justify-between gap-3',
                'px-5 py-3 active:bg-muted',
                !last && 'border-b border-border',
            )}
        >
            <Text className="text-dense">{label}</Text>
            <ExternalLink size={16} color={colors['muted-foreground']} />
        </Pressable>
    );
}
