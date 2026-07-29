import { Pressable, View } from 'react-native';
import { router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import {
    Bell,
    Briefcase,
    PackageOpen,
    Receipt,
    ShieldCheck,
    UserRound,
} from 'lucide-react-native';

import {
    Badge,
    Button,
    Card,
    Heading,
    NavRow,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { fetchMe } from '@/features/account/api';
import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import { useSession } from '@/lib/auth/session';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemePreference } from '@/theme/ThemeProvider';
import { type ThemePreference } from '@/theme/themePreference';

/**
 * Account hub.
 *
 * The web profile is a row of tabs; on a phone that is the wrong shape, so the
 * same capabilities become a list of rows that push their own screen. The hub
 * itself stays short: who you are, where to go, and the two actions that belong
 * to the device rather than to the account (theme, sign out).
 */
export default function ProfileScreen() {
    const { signOut } = useSession();
    const {
        data: user,
        isLoading,
        error,
        refetch,
    } = useQuery({ queryKey: ['me'], queryFn: fetchMe });

    useAuthErrorSignOut(error);

    const fullName = user
        ? [user.firstName, user.lastName].filter(Boolean).join(' ')
        : '';

    return (
        <Screen scroll className="gap-6 p-6">
            <Heading>Twoje konto</Heading>

            <QueryState
                isLoading={isLoading}
                isError={!!error}
                onRetry={refetch}
                errorText="Nie udało się wczytać konta."
            >
                {user ? (
                    <Card className="gap-1">
                        <Text weight="bold" className="text-lg">
                            {fullName || user.email}
                        </Text>
                        <Text className="text-muted-foreground">
                            {user.email}
                        </Text>
                        {!user.emailVerifiedAt ? (
                            <View className="mt-2 self-start">
                                <Badge variant="pending">
                                    E-mail niepotwierdzony
                                </Badge>
                            </View>
                        ) : null}
                    </Card>
                ) : null}
            </QueryState>

            <Card className="gap-0 p-0">
                <NavRow
                    icon={UserRound}
                    label="Dane"
                    description="Imię, nazwisko, telefon i data urodzenia"
                    onPress={() => router.push('/profil/dane')}
                />
                <View className="h-px bg-border" />
                <NavRow
                    icon={Bell}
                    label="Powiadomienia"
                    description="Kanały i tematy, o których informujemy"
                    onPress={() => router.push('/profil/preferencje')}
                />
                <View className="h-px bg-border" />
                <NavRow
                    icon={PackageOpen}
                    label="Usługi i godziny"
                    description="Wykupione pakiety godzin i usługi dodatkowe"
                    onPress={() => router.push('/profil/uslugi')}
                />
                <View className="h-px bg-border" />
                <NavRow
                    icon={Receipt}
                    label="Płatności"
                    description="Historia, dokumenty sprzedaży i subskrypcje"
                    onPress={() => router.push('/profil/platnosci')}
                />
                <View className="h-px bg-border" />
                <NavRow
                    icon={ShieldCheck}
                    label="Bezpieczeństwo"
                    description="Hasło, historia logowań i usunięcie konta"
                    onPress={() => router.push('/profil/bezpieczenstwo')}
                />
            </Card>

            <SchoolWorkEntry />

            <Card className="gap-3">
                <Text weight="bold">Wygląd</Text>
                <ThemeSegmentedControl />
            </Card>

            <Button
                variant="outline"
                className="self-start"
                onPress={() => void signOut()}
            >
                Wyloguj się
            </Button>
        </Screen>
    );
}

// Entry into the school-work panel, shown only for users who are active staff
// at a school. Learner-only users resolve to no-school and never see it.
function SchoolWorkEntry() {
    const { status, activeSchool } = useActiveSchool();

    if (status !== 'ready' || !activeSchool) return null;

    return (
        <Card className="gap-0 p-0">
            <NavRow
                icon={Briefcase}
                label="Praca w szkole"
                description={activeSchool.schoolName}
                onPress={() => router.push('/szkola')}
            />
        </Card>
    );
}

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
    { value: 'light', label: 'Jasny' },
    { value: 'dark', label: 'Ciemny' },
    { value: 'system', label: 'System' },
];

function ThemeSegmentedControl() {
    const { preference, setPreference } = useThemePreference();
    return (
        <View className="flex-row gap-2">
            {THEME_OPTIONS.map(({ value, label }) => {
                const isActive = preference === value;
                return (
                    <Pressable
                        key={value}
                        onPress={() => setPreference(value)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isActive }}
                        className={`min-h-[44px] flex-1 items-center justify-center rounded-lg border ${
                            isActive
                                ? 'border-primary bg-primary'
                                : 'border-border bg-muted'
                        }`}
                    >
                        <Text
                            className={`text-sm ${
                                isActive
                                    ? 'text-primary-foreground'
                                    : 'text-foreground'
                            }`}
                        >
                            {label}
                        </Text>
                    </Pressable>
                );
            })}
        </View>
    );
}
