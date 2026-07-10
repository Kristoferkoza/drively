import { useEffect } from 'react';
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    Text,
    View,
} from 'react-native';

import { useQuery } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';

import { fetchMe } from '@/features/account/api';
import { AuthError } from '@/lib/api/client';
import { useSession } from '@/lib/auth/session';

export default function AccountScreen() {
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
        <SafeAreaView
            style={{ flex: 1, backgroundColor: '#ffffff' }}
            edges={['top', 'bottom']}
        >
            <ScrollView className="flex-1">
                <View className="gap-6 p-6">
                    <Text className="text-2xl font-bold text-slate-900">
                        Twoje konto
                    </Text>

                    {isLoading ? (
                        <View className="items-center py-10">
                            <ActivityIndicator />
                        </View>
                    ) : error ? (
                        <View className="gap-3">
                            <Text className="text-base text-red-600">
                                Nie udalo sie wczytac konta.
                            </Text>
                            <Pressable
                                onPress={() => refetch()}
                                accessibilityRole="button"
                                className="self-start rounded-lg bg-slate-100 px-4 py-2 active:opacity-80"
                            >
                                <Text className="font-bold text-slate-900">
                                    Sprobuj ponownie
                                </Text>
                            </Pressable>
                        </View>
                    ) : user ? (
                        <View className="gap-4">
                            <Row
                                label="Imie i nazwisko"
                                value={fullName || '-'}
                            />
                            <Row label="E-mail" value={user.email} />
                            <Row label="Telefon" value={user.phone || '-'} />
                            <Row
                                label="E-mail potwierdzony"
                                value={user.emailVerifiedAt ? 'Tak' : 'Nie'}
                            />
                        </View>
                    ) : null}

                    <Pressable
                        onPress={() => void signOut()}
                        accessibilityRole="button"
                        className="mt-2 self-start rounded-xl border border-slate-300 px-5 py-3 active:opacity-80"
                    >
                        <Text className="font-bold text-slate-900">
                            Wyloguj sie
                        </Text>
                    </Pressable>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

function Row({ label, value }: { label: string; value: string }) {
    return (
        <View className="gap-1 border-b border-slate-100 pb-3">
            <Text className="text-sm text-slate-500">{label}</Text>
            <Text className="text-base text-slate-900">{value}</Text>
        </View>
    );
}
