import { View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';

import { BookOpen } from 'lucide-react-native';

import { Button, EmptyState, QueryState, Screen } from '@/components/ui';
import { CourseOverview } from '@/features/courses/CourseOverview';
import { useMyCourse } from '@/features/courses/useMyCourse';
import { cn } from '@/lib/cn';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { tabRoutes } from '@/lib/routes';

export default function CourseDetailScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();

    const { data: course, isLoading, error, refetch } = useMyCourse(uuid);

    useAuthErrorSignOut(error);

    return (
        // The native stack header owns the top inset, so only guard the bottom.
        <Screen
            scroll
            edges={['bottom']}
            className="pb-6"
            // Only when there is a uuid to spend it on: `refetch` ignores
            // `enabled`, so a pull on a route opened without one would ask the
            // API for `/my-courses/undefined/`.
            onRefresh={uuid ? refetch : undefined}
        >
            {/* Generic on purpose: the header below names the course in full,
                and both are on screen together, so putting the course label
                here too said the same thing twice in two sizes. */}
            <Stack.Screen options={{ title: 'Kurs' }} />

            {/* The header and the groups run to the edges by design, so the
                padding belongs to the two states that are neither of those. */}
            <View className={cn((isLoading || !!error) && 'px-5 pt-5')}>
                <QueryState
                    skeleton="detail"
                    loadingLabel="Wczytuję kurs"
                    isLoading={isLoading}
                    isError={!!error}
                    onRetry={refetch}
                    errorText="Nie udało się wczytać kursu."
                    // A notification deep-links straight here, which makes this
                    // the root of its own stack with no back arrow. If the course
                    // is gone, retry can never succeed and only leaving works.
                    secondaryAction={{
                        label: 'Wróć do kursów',
                        onPress: () =>
                            router.replace(tabRoutes.courses.format()),
                    }}
                >
                    {course ? (
                        <CourseOverview course={course} />
                    ) : (
                        <EmptyState
                            icon={BookOpen}
                            title="Nie znaleziono kursu"
                            description="Ten kurs nie jest już dostępny."
                            action={
                                <Button
                                    variant="outline"
                                    onPress={() =>
                                        router.replace(
                                            tabRoutes.courses.format(),
                                        )
                                    }
                                >
                                    Wróć do kursów
                                </Button>
                            }
                        />
                    )}
                </QueryState>
            </View>
        </Screen>
    );
}
