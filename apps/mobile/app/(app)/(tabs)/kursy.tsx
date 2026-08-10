import { FlatList, View } from 'react-native';

import { useQuery } from '@tanstack/react-query';
import { BookOpen } from 'lucide-react-native';

import { EmptyState, Heading, QueryState, Screen } from '@/components/ui';
import { CourseCard } from '@/features/courses/CourseCard';
import { fetchMyCourses } from '@/features/courses/api';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

export default function CoursesScreen() {
    const {
        data: courses,
        isLoading,
        error,
        refetch,
    } = useQuery({ queryKey: ['my-courses'], queryFn: fetchMyCourses });

    useAuthErrorSignOut(error);

    return (
        <Screen edges={['top']} className="gap-4 p-6">
            <Heading>Moje kursy</Heading>

            <QueryState
                skeleton="list"
                loadingLabel="Wczytuję kursy"
                isLoading={isLoading}
                isError={!!error}
                onRetry={refetch}
                errorText="Nie udało się wczytać kursów."
            >
                <FlatList
                    className="flex-1"
                    data={courses}
                    keyExtractor={(course) => course.uuid}
                    renderItem={({ item }) => <CourseCard course={item} />}
                    ItemSeparatorComponent={() => <View className="h-4" />}
                    showsVerticalScrollIndicator={false}
                    ListEmptyComponent={
                        <EmptyState
                            icon={BookOpen}
                            title="Brak kursów"
                            description="Nie masz jeszcze zapisanych kursów."
                        />
                    }
                />
            </QueryState>
        </Screen>
    );
}
