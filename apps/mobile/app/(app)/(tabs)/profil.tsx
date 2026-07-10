import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { useQuery } from '@tanstack/react-query';

import { Badge, Button, Card, Heading, Screen, Text } from '@/components/ui';
import { fetchMe } from '@/features/account/api';
import { AuthError } from '@/lib/api/client';
import { useSession } from '@/lib/auth/session';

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
                        Nie udalo sie wczytac konta.
                    </Text>
                    <Button
                        variant="outline"
                        size="sm"
                        onPress={() => refetch()}
                    >
                        Sprobuj ponownie
                    </Button>
                </View>
            ) : user ? (
                <Card className="gap-4">
                    <Row label="Imie i nazwisko" value={fullName || '-'} />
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

            <Button
                variant="outline"
                className="self-start"
                onPress={() => void signOut()}
            >
                Wyloguj sie
            </Button>
        </Screen>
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
