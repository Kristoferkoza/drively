import { ActivityIndicator, Pressable, View } from 'react-native';
import { router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { Briefcase, ChevronRight } from 'lucide-react-native';

import { Badge, Button, Card, Heading, Screen, Text } from '@/components/ui';
import { fetchMe } from '@/features/account/api';
import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import { useSession } from '@/lib/auth/session';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemePreference } from '@/theme/ThemeProvider';
import { type ThemePreference } from '@/theme/themePreference';
import { useThemeColors } from '@/theme/useThemeColors';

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

            {isLoading ? (
                <View className="items-center py-10">
                    <ActivityIndicator />
                </View>
            ) : error ? (
                <View className="gap-3">
                    <Text className="text-destructive">
                        Nie udało się wczytać konta.
                    </Text>
                    <Button
                        variant="outline"
                        size="sm"
                        onPress={() => refetch()}
                    >
                        Spróbuj ponownie
                    </Button>
                </View>
            ) : user ? (
                <Card className="gap-4">
                    <Row label="Imię i nazwisko" value={fullName || '-'} />
                    <Row label="E-mail" value={user.email} />
                    <Row label="Telefon" value={user.phone || '-'} />
                    <View className="gap-1">
                        <Text className="text-sm text-muted-foreground">
                            E-mail potwierdzony
                        </Text>
                        <Badge
                            variant={
                                user.emailVerifiedAt ? 'success' : 'pending'
                            }
                        >
                            {user.emailVerifiedAt ? 'Tak' : 'Nie'}
                        </Badge>
                    </View>
                </Card>
            ) : null}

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
    const colors = useThemeColors();

    if (status !== 'ready' || !activeSchool) return null;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel="Praca w szkole"
            onPress={() => router.push('/szkola')}
            className="active:opacity-80"
        >
            <Card className="flex-row items-center gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-full bg-muted">
                    <Briefcase size={20} color={colors.primary} />
                </View>
                <View className="flex-1 gap-0.5">
                    <Text weight="bold">Praca w szkole</Text>
                    <Text className="text-sm text-muted-foreground">
                        {activeSchool.schoolName}
                    </Text>
                </View>
                <ChevronRight size={20} color={colors['muted-foreground']} />
            </Card>
        </Pressable>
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
                        className={`flex-1 items-center rounded-lg border py-2 ${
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

function Row({ label, value }: { label: string; value: string }) {
    return (
        <View className="gap-1 border-b border-muted pb-3">
            <Text className="text-sm text-muted-foreground">{label}</Text>
            <Text>{value}</Text>
        </View>
    );
}
