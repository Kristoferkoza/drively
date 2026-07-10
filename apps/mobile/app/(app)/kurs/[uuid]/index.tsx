import { ActivityIndicator, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { BookOpen } from 'lucide-react-native';

import { Button, EmptyState, Screen, Text } from '@/components/ui';
import { CourseDetail } from '@/features/courses/CourseDetail';
import { fetchMyCourse } from '@/features/courses/api';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

export default function CourseDetailScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();

    const {
        data: course,
        isLoading,
        error,
        refetch,
    } = useQuery({
        queryKey: ['my-course', uuid],
        queryFn: () => fetchMyCourse(uuid),
        enabled: Boolean(uuid),
    });

    useAuthErrorSignOut(error);

    const title = course?.courseLabel?.trim() || 'Szczegóły kursu';

    return (
        // The native stack header owns the top inset, so only guard the bottom.
        <Screen scroll edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ headerShown: true, title }} />

            {isLoading ? (
                <View className="items-center py-10">
                    <ActivityIndicator />
                </View>
            ) : error ? (
                <View className="gap-3">
                    <Text className="text-destructive">
                        Nie udało się wczytać kursu.
                    </Text>
                    <Button
                        variant="outline"
                        size="sm"
                        onPress={() => refetch()}
                    >
                        Spróbuj ponownie
                    </Button>
                </View>
            ) : course ? (
                <CourseDetail course={course} />
            ) : (
                <EmptyState
                    icon={BookOpen}
                    title="Nie znaleziono kursu"
                    description="Ten kurs nie jest już dostępny."
                />
            )}
        </Screen>
    );
}
