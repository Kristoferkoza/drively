import { ActivityIndicator, FlatList, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { GraduationCap } from 'lucide-react-native';

import { Button, EmptyState, Screen, Text } from '@/components/ui';
import { ExamAttemptCard } from '@/features/theory/ExamAttemptCard';
import {
    DEFAULT_LICENSE_CATEGORY,
    fetchExamAttempts,
} from '@/features/theory/api';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

export default function ExamHistoryScreen() {
    const params = useLocalSearchParams<{ licenseCategory?: string }>();
    const code = params.licenseCategory || DEFAULT_LICENSE_CATEGORY;

    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ['theory', 'attempts', code],
        queryFn: () => fetchExamAttempts(code),
    });
    useAuthErrorSignOut(error);

    return (
        <Screen edges={[]}>
            <Stack.Screen
                options={{ headerShown: true, title: 'Historia egzaminów' }}
            />
            {isLoading ? (
                <View className="flex-1 items-center justify-center">
                    <ActivityIndicator />
                </View>
            ) : error ? (
                <View className="flex-1 items-center justify-center gap-3 p-6">
                    <Text className="text-destructive">
                        Nie udało się wczytać historii.
                    </Text>
                    <Button
                        variant="outline"
                        size="sm"
                        onPress={() => refetch()}
                    >
                        Spróbuj ponownie
                    </Button>
                </View>
            ) : (
                <FlatList
                    data={data ?? []}
                    keyExtractor={(attempt) => attempt.sessionId}
                    renderItem={({ item }) => (
                        <ExamAttemptCard attempt={item} />
                    )}
                    contentContainerClassName="gap-3 p-6"
                    ListEmptyComponent={
                        <EmptyState
                            icon={GraduationCap}
                            title="Brak egzaminów"
                            description="Twoje ukończone egzaminy próbne pojawią się tutaj."
                        />
                    }
                />
            )}
        </Screen>
    );
}
