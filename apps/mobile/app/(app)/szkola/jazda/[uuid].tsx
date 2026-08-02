import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';

import { QueryState, Screen } from '@/components/ui';
import { LessonDetail } from '@/features/lessons/LessonDetail';
import { fetchSchoolLesson } from '@/features/lessons/api';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// Lesson detail, opened from the school-work home or the week agenda. A deep
// link still guards on the lessons section, since hiding the row is not
// authorization; the backend narrows further - a member who only teaches gets
// 404 for a colleague's lesson, and that lands here as a plain error state.
export default function SchoolLessonDetailScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const access = useSchoolAccess('lessons:view');
    const schoolUuid = access.schoolUuid;

    const lesson = useQuery({
        queryKey: ['school-lesson', schoolUuid, uuid],
        queryFn: () => fetchSchoolLesson(schoolUuid as string, uuid),
        enabled: !!schoolUuid && !!uuid,
    });
    useAuthErrorSignOut(lesson.error);

    return (
        <Screen scroll edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ headerShown: true, title: 'Jazda' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do jazd tej szkoły."
            >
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
            </SchoolGate>
        </Screen>
    );
}
