import { ActivityIndicator, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { ShieldOff } from 'lucide-react-native';

import { Button, EmptyState, QueryState, Screen, Text } from '@/components/ui';
import { LessonDetail } from '@/features/lessons/LessonDetail';
import { fetchSchoolLesson } from '@/features/lessons/api';
import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import { hasCapability } from '@/lib/permissions/capabilities';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// Lesson detail, opened from the school-work home or the week agenda. A deep
// link still guards on the lessons section, since hiding the row is not
// authorization; the backend narrows further - a member who only teaches gets
// 404 for a colleague's lesson, and that lands here as a plain error state.
export default function SchoolLessonDetailScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const { status, activeSchool, refetch } = useActiveSchool();
    const schoolUuid = activeSchool?.uuid;
    const allowed =
        !!activeSchool &&
        hasCapability(activeSchool.capabilities, 'lessons:view');

    const lesson = useQuery({
        queryKey: ['school-lesson', schoolUuid, uuid],
        queryFn: () => fetchSchoolLesson(schoolUuid as string, uuid),
        enabled: !!schoolUuid && allowed && !!uuid,
    });
    useAuthErrorSignOut(lesson.error);

    return (
        <Screen scroll edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ headerShown: true, title: 'Jazda' }} />

            {status === 'loading' ? (
                <View className="items-center py-10">
                    <ActivityIndicator />
                </View>
            ) : status === 'error' ? (
                <View className="gap-3">
                    <Text className="text-destructive">
                        Nie udało się wczytać danych szkoły.
                    </Text>
                    <Button variant="outline" size="sm" onPress={refetch}>
                        Spróbuj ponownie
                    </Button>
                </View>
            ) : !activeSchool ? (
                <EmptyState
                    icon={ShieldOff}
                    title="Brak szkoły"
                    description="Nie pracujesz obecnie w żadnej szkole."
                />
            ) : !allowed ? (
                <EmptyState
                    icon={ShieldOff}
                    title="Brak dostępu"
                    description="Nie masz uprawnień do jazd tej szkoły."
                />
            ) : (
                <QueryState
                    isLoading={lesson.isLoading}
                    isError={!!lesson.error}
                    onRetry={lesson.refetch}
                    errorText="Nie udało się wczytać tej jazdy."
                >
                    {lesson.data ? (
                        <LessonDetail
                            lesson={lesson.data}
                            schoolUuid={schoolUuid as string}
                        />
                    ) : null}
                </QueryState>
            )}
        </Screen>
    );
}
