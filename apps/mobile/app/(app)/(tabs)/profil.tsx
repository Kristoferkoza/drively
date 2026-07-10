import { useEffect } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { useQuery } from '@tanstack/react-query';

import { Badge, Button, Card, Heading, Screen, Text } from '@/components/ui';
import { fetchMe } from '@/features/account/api';
import { AuthError } from '@/lib/api/client';
import { useSession } from '@/lib/auth/session';
import { useThemePreference } from '@/theme/ThemeProvider';
import { type ThemePreference } from '@/theme/themePreference';

export default function ProfileScreen() {
    const { signOut } = useSession();
    const {
        data: user,
        isLoading,
        error,
        refetch,
    } = useQuery({ queryKey: ['me'], queryFn: fetchMe });

    // Unrecoverable auth (refresh expired/blacklisted) -> back to the login screen.
    useEffect(() => {
        if (error instanceof AuthError) void signOut();
    }, [error, signOut]);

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
