import { useEffect } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { GraduationCap } from 'lucide-react-native';

import { Button, EmptyState, Screen, Text } from '@/components/ui';
import { CourseExamCard } from '@/features/courses/CourseExamCard';
import { fetchCourseExams } from '@/features/courses/api';
import { AuthError } from '@/lib/api/client';
import { useSession } from '@/lib/auth/session';

export default function CourseExamsScreen() {
    const { signOut } = useSession();
    const { uuid } = useLocalSearchParams<{ uuid: string }>();

    const {
        data: exams,
        isLoading,
        error,
        refetch,
    } = useQuery({
        queryKey: ['my-course', uuid, 'exams'],
        queryFn: () => fetchCourseExams(uuid),
        enabled: Boolean(uuid),
    });

    // Unrecoverable auth (refresh expired/blacklisted) -> back to the login screen.
    useEffect(() => {
        if (error instanceof AuthError) void signOut();
    }, [error, signOut]);

    return (
        // The native stack header owns the top inset, so only guard the bottom.
        <Screen edges={['bottom']} className="p-6">
            <Stack.Screen options={{ headerShown: true, title: 'Egzaminy' }} />

            {isLoading ? (
                <View className="items-center py-10">
                    <ActivityIndicator />
                </View>
            ) : error ? (
                <View className="gap-3">
                    <Text className="text-destructive">
                        Nie udało się wczytać egzaminów.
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
                    className="flex-1"
                    data={exams}
                    keyExtractor={(exam) => exam.uuid}
                    renderItem={({ item }) => <CourseExamCard exam={item} />}
                    ItemSeparatorComponent={() => <View className="h-4" />}
                    showsVerticalScrollIndicator={false}
                    ListEmptyComponent={
                        <EmptyState
                            icon={GraduationCap}
                            title="Brak egzaminów"
                            description="Nie masz jeszcze zaplanowanych ani zapisanych egzaminów."
                        />
                    }
                />
            )}
        </Screen>
    );
}
