import { FlatList, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { GraduationCap } from 'lucide-react-native';

import { EmptyState, QueryState, Screen } from '@/components/ui';
import { CourseExamCard } from '@/features/courses/CourseExamCard';
import { fetchCourseExams } from '@/features/courses/api';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

export default function CourseExamsScreen() {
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

    useAuthErrorSignOut(error);

    return (
        // The native stack header owns the top inset, so only guard the bottom.
        <Screen edges={['bottom']} className="p-6">
            <Stack.Screen options={{ headerShown: true, title: 'Egzaminy' }} />

            <QueryState
                isLoading={isLoading}
                isError={!!error}
                onRetry={refetch}
                errorText="Nie udało się wczytać egzaminów."
            >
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
            </QueryState>
        </Screen>
    );
}
