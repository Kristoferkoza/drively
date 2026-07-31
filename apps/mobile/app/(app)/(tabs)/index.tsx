import { useMemo } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { BookOpen, GraduationCap } from 'lucide-react-native';

import {
    Button,
    EmptyState,
    Heading,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { fetchMe, type User } from '@/features/account/api';
import { fetchMyCourses } from '@/features/courses/api';
import { fetchCourseReadiness } from '@/features/courses/readiness';
import { FeedTaskCard } from '@/features/feed/FeedTaskCard';
import { buildFeedTasks, primaryCourse } from '@/features/feed/tasks';
import {
    fetchLicenseCategories,
    fetchTheorySummary,
    resolveLicenseCategory,
} from '@/features/theory/api';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * "Co teraz?" — the screen the learner opens to find out what is on them.
 *
 * It replaced a wall of four metric tiles. Tiles told the learner how they were
 * doing; nobody opens an app to read a scoreboard about their own driving
 * course. The feed answers the question they actually have, in the order the
 * answers expire.
 */
export default function HomeScreen() {
    const meQuery = useQuery({ queryKey: ['me'], queryFn: fetchMe });
    const coursesQuery = useQuery({
        queryKey: ['my-courses'],
        queryFn: fetchMyCourses,
    });
    const categoriesQuery = useQuery({
        queryKey: ['theory', 'categories'],
        queryFn: fetchLicenseCategories,
    });
    const code = categoriesQuery.data
        ? resolveLicenseCategory(categoriesQuery.data)
        : undefined;
    const summaryQuery = useQuery({
        queryKey: ['theory', 'summary', code],
        queryFn: () => fetchTheorySummary(code as string),
        enabled: Boolean(code),
    });

    useAuthErrorSignOut(coursesQuery.error ?? categoriesQuery.error);

    const course = coursesQuery.data ? primaryCourse(coursesQuery.data) : null;
    // Readiness needs a course uuid, so it can only start once the course list
    // has landed. Like the theory summary, it enriches the feed rather than
    // gating it: paperwork appears when its answer arrives.
    const readinessQuery = useQuery({
        queryKey: ['course-readiness', course?.uuid],
        queryFn: () => fetchCourseReadiness(course?.uuid as string),
        enabled: Boolean(course?.uuid),
    });

    const tasks = useMemo(
        () =>
            buildFeedTasks({
                course,
                theory: summaryQuery.data ?? null,
                readiness: readinessQuery.data ?? null,
            }),
        [course, summaryQuery.data, readinessQuery.data],
    );

    return (
        <Screen scroll edges={['top']} className="gap-6 p-6">
            <View className="gap-1">
                <Heading>Cześć, {welcomeName(meQuery.data)}</Heading>
                {course ? (
                    <Text className="text-muted-foreground">
                        Kurs kategorii {course.category} · {course.school.name}
                    </Text>
                ) : null}
            </View>

            {course ? <PracticeProgress course={course} /> : null}

            <View className="gap-3">
                <Heading className="text-lg">Co teraz?</Heading>

                {/* The theory summary only enriches a line of copy, so its
                    loading state must not hold the feed hostage. */}
                <QueryState
                    isLoading={coursesQuery.isLoading}
                    isError={!!coursesQuery.error}
                    onRetry={coursesQuery.refetch}
                    errorText="Nie udało się wczytać Twojego kursu."
                >
                    {tasks.length > 0 ? (
                        <View className="gap-3">
                            {tasks.map((task) => (
                                <FeedTaskCard key={task.id} task={task} />
                            ))}
                        </View>
                    ) : course ? (
                        <EmptyState
                            icon={GraduationCap}
                            title="Nic nie czeka na Ciebie"
                            description="Nie ma zaległości ani terminu do potwierdzenia. Zajrzyj do kursu, żeby zaplanować kolejną jazdę."
                            action={
                                <Button
                                    variant="outline"
                                    onPress={() =>
                                        router.push(`/kurs/${course.uuid}`)
                                    }
                                >
                                    Otwórz kurs
                                </Button>
                            }
                        />
                    ) : (
                        <EmptyState
                            icon={BookOpen}
                            title="Nie masz jeszcze kursu"
                            description="Gdy szkoła zapisze Cię na kurs, zobaczysz tu wszystko, co masz do zrobienia. Do tego czasu możesz uczyć się teorii."
                            action={
                                <Button
                                    variant="outline"
                                    onPress={() => router.push('/teoria')}
                                >
                                    Ucz się teorii
                                </Button>
                            }
                        />
                    )}
                </QueryState>
            </View>
        </Screen>
    );
}

/** One honest number: how much of the practical course is behind you. */
function PracticeProgress({
    course,
}: {
    course: NonNullable<ReturnType<typeof primaryCourse>>;
}) {
    const { done, required } = course.progress.practice;
    const ratio = required > 0 ? Math.min(done / required, 1) : 0;

    return (
        <View className="gap-2">
            <View
                className="h-2 overflow-hidden rounded-sm bg-muted"
                accessibilityRole="progressbar"
                accessibilityLabel={`Postęp jazd: ${done} z ${required} godzin`}
            >
                <View
                    className="h-full rounded-sm bg-primary"
                    style={{ width: `${Math.round(ratio * 100)}%` }}
                />
            </View>
            <Text className="text-sm text-muted-foreground">
                {required > 0
                    ? `${done} z ${required} godzin jazd`
                    : 'Kurs bez wymaganych godzin jazd'}
            </Text>
        </View>
    );
}

function welcomeName(user: User | undefined): string {
    if (!user) return 'Kursancie';
    const first = user.firstName?.trim();
    if (first) return first;
    return user.email.split('@')[0] || 'Kursancie';
}
