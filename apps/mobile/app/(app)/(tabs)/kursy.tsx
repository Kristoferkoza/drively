import { useEffect } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';

import { useQuery } from '@tanstack/react-query';
import { BookOpen } from 'lucide-react-native';

import { Button, EmptyState, Heading, Screen, Text } from '@/components/ui';
import { CourseCard } from '@/features/courses/CourseCard';
import { fetchMyCourses } from '@/features/courses/api';
import { AuthError } from '@/lib/api/client';
import { useSession } from '@/lib/auth/session';

export default function CoursesScreen() {
    const { signOut } = useSession();
    const {
        data: courses,
        isLoading,
        error,
        refetch,
    } = useQuery({ queryKey: ['my-courses'], queryFn: fetchMyCourses });

    // Unrecoverable auth (refresh expired/blacklisted) -> back to the login screen.
    useEffect(() => {
        if (error instanceof AuthError) void signOut();
    }, [error, signOut]);

    return (
        <Screen className="gap-4 p-6">
            <Heading>Moje kursy</Heading>

            {isLoading ? (
                <View className="items-center py-10">
                    <ActivityIndicator />
                </View>
            ) : error ? (
                <View className="gap-3">
                    <Text className="text-destructive">
                        Nie udalo sie wczytac kursow.
                    </Text>
                    <Button
                        variant="outline"
                        size="sm"
                        onPress={() => refetch()}
                    >
                        Sprobuj ponownie
                    </Button>
                </View>
            ) : (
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
                            title="Brak kursow"
                            description="Nie masz jeszcze zapisanych kursow."
                        />
                    }
                />
            )}
        </Screen>
    );
}
