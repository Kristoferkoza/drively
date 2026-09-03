import { useMemo } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import {
    BookOpen,
    Briefcase,
    GraduationCap,
    MessageSquare,
} from 'lucide-react-native';

import {
    Button,
    EmptyState,
    Group,
    Label,
    NavRow,
    QueryState,
    Row,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { fetchMe, type User } from '@/features/account/api';
import { fetchMyCourses } from '@/features/courses/api';
import { fetchCourseReadiness } from '@/features/courses/readiness';
import { FeedTaskRow } from '@/features/feed/FeedTaskRow';
import {
    buildFeedTasks,
    primaryCourse,
    showsCourseFeed,
} from '@/features/feed/tasks';
import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import { type SchoolMembership } from '@/features/memberships/api';
import {
    fetchLicenseCategories,
    fetchTheorySummary,
    resolveLicenseCategory,
} from '@/features/theory/api';
import { formatDateTime } from '@/lib/date';
import { plural } from '@/lib/plural';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * "Co teraz?", the screen the learner opens to find out what is on them.
 *
 * It replaced a wall of four metric tiles. Tiles told the learner how they were
 * doing; nobody opens an app to read a scoreboard about their own driving
 * course. The feed answers the question they actually have, in the order the
 * answers expire.
 *
 * The course is the object of this screen, which is why it goes on the plate:
 * a feed looks like it has no subject until you notice that everything on it
 * belongs to one course, and that the only number worth putting beside the
 * greeting is how far along that course is.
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

    // Active staff at at least one school, the same test the tab bar uses
    // (features/navigation/tabs.ts) to decide whether this person gets a
    // "Praca" tab at all.
    const { status, memberships } = useActiveSchool();
    const isStaff = status === 'ready' && memberships.length > 0;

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

    const name = welcomeName(meQuery.data);

    return (
        <Screen
            scroll
            edges={['top']}
            className="pb-6"
            onRefresh={coursesQuery.refetch}
        >
            <ScreenHeader
                // Without a course there is no category to show, so the plate
                // falls back to the trade's own letter rather than an empty box.
                plate={course?.category ?? 'L'}
                eyebrow={course?.school.name}
                title={name ? `Cześć, ${name}` : 'Cześć'}
            >
                {course && <PracticeProgress course={course} />}
            </ScreenHeader>

            {/* Composed from what this person has, not from what they are
                called: active staff get a way to their work day even with no
                course of their own (mirrors the web home screen's blocks). */}
            {isStaff && <WorkSignpost memberships={memberships} />}

            {showsCourseFeed({ isStaff, hasCourse: Boolean(course) }) && (
                <>
                    {/* `Group` spelled out rather than used, for one reason:
                        the heading has to survive the loading and error
                        states that QueryState renders instead of the rows,
                        and a Group would take it away with them. The surface
                        is the Group's own, so this block and the real Group
                        below it read at one level. */}
                    <Label className="px-5 pb-2 pt-5">Co teraz</Label>

                    {/* The theory summary only enriches a line of copy, so
                        its loading state must not hold the feed hostage. */}
                    <QueryState
                        isLoading={coursesQuery.isLoading}
                        isError={!!coursesQuery.error}
                        onRetry={coursesQuery.refetch}
                        errorText="Nie udało się wczytać Twojego kursu."
                    >
                        {tasks.length > 0 ? (
                            <View className="border-y border-border bg-card">
                                {tasks.map((task) => (
                                    <FeedTaskRow key={task.id} task={task} />
                                ))}
                            </View>
                        ) : (
                            <View className="px-5">
                                {course ? (
                                    <EmptyState
                                        icon={GraduationCap}
                                        title="Nic nie czeka na Ciebie"
                                        description="Nie ma zaległości ani terminu do potwierdzenia. Zajrzyj do kursu, żeby zaplanować kolejną jazdę."
                                        action={
                                            <Button
                                                variant="outline"
                                                onPress={() =>
                                                    router.push(
                                                        `/kurs/${course.uuid}`,
                                                    )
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
                                                onPress={() =>
                                                    router.push('/teoria')
                                                }
                                            >
                                                Ucz się teorii
                                            </Button>
                                        }
                                    />
                                )}
                            </View>
                        )}
                    </QueryState>
                </>
            )}

            {course && <CourseFacts course={course} />}
        </Screen>
    );
}

/**
 * The course as a handful of facts, under the feed.
 *
 * The feed answers "what is on me"; on a quiet week that is one row, and the
 * screen used to end there with two thirds of it empty. These are the things a
 * learner looks up rather than acts on, so they belong below the tasks and in
 * the calmest form the grammar has. Nothing here costs a request: every field
 * comes from the course list this screen already fetched.
 */
function CourseFacts({
    course,
}: {
    course: NonNullable<ReturnType<typeof primaryCourse>>;
}) {
    const instructor = course.instructor;

    return (
        <>
            <Group title="Twój kurs" className="mt-2">
                <Row
                    label="Kurs"
                    value={course.courseLabel || `Kategoria ${course.category}`}
                />
                <Row
                    label="Szkoła"
                    value={`${course.school.name}, ${course.school.city}`}
                />
                <Row
                    label="Instruktor"
                    value={
                        instructor?.assigned && instructor.name
                            ? instructor.name
                            : 'jeszcze nieprzydzielony'
                    }
                />
                <Row
                    label="Najbliższa jazda"
                    value={
                        course.nextLessonAt
                            ? formatDateTime(course.nextLessonAt)
                            : 'brak terminu'
                    }
                    last
                />
            </Group>

            <Group>
                {course.chatUnreadCount > 0 && (
                    <NavRow
                        icon={MessageSquare}
                        label="Wiadomości od szkoły"
                        description={`${course.chatUnreadCount} ${plural(
                            course.chatUnreadCount,
                            'nieprzeczytana',
                            'nieprzeczytane',
                            'nieprzeczytanych',
                        )}`}
                        onPress={() =>
                            router.push(`/kurs/${course.uuid}/wiadomosci`)
                        }
                    />
                )}
                <NavRow
                    icon={GraduationCap}
                    label="Otwórz kurs"
                    description="Jazdy, formalności, egzaminy i płatności"
                    onPress={() => router.push(`/kurs/${course.uuid}`)}
                    last
                />
            </Group>
        </>
    );
}

/**
 * One honest number: how much of the practical course is behind you.
 *
 * It sits on the plate rather than under it, because it belongs to the course
 * the plate names. The percentage is spelled out next to the hours: a bar on
 * its own is a shape, and the hours are what the learner is actually counting.
 */
function PracticeProgress({
    course,
}: {
    course: NonNullable<ReturnType<typeof primaryCourse>>;
}) {
    const { done, required } = course.progress.practice;
    const ratio = required > 0 ? Math.min(done / required, 1) : 0;
    const percent = Math.round(ratio * 100);

    return (
        <View className="gap-2 border-t border-primary-foreground/25 pt-4">
            <View className="flex-row items-end justify-between">
                <Label className="text-primary-foreground opacity-70">
                    Jazdy
                </Label>
                <Text
                    weight="bold"
                    className="text-dense text-primary-foreground"
                    style={{ fontVariant: ['tabular-nums'] }}
                >
                    {/* "godzin", not "godzin jazd": the label beside this line
                        already says Jazdy. */}
                    {required > 0
                        ? `${done} z ${required} godzin · ${percent}%`
                        : 'Kurs bez wymaganych godzin jazd'}
                </Text>
            </View>
            {required > 0 && (
                <View
                    className="h-1.5 overflow-hidden rounded-sm bg-primary-foreground/25"
                    accessibilityRole="progressbar"
                    accessibilityLabel={`Postęp jazd: ${done} z ${required} godzin`}
                >
                    <View
                        className="h-full bg-primary-foreground"
                        style={{ width: `${percent}%` }}
                    />
                </View>
            )}
        </View>
    );
}

function welcomeName(user: User | undefined): string | null {
    if (!user) return null;
    const first = user.firstName?.trim();
    if (first) return first;
    return user.email.split('@')[0] || null;
}

/**
 * The way in to this person's work day, for whoever has one.
 *
 * A signpost, not a second "Praca" tab on this screen: what is on today
 * already lives there (school-work hub), this only says which school(s) and
 * points at it, so a school employee with no course of their own is not left
 * facing a prompt written for a prospective learner.
 */
function WorkSignpost({
    memberships,
}: {
    memberships: readonly SchoolMembership[];
}) {
    return (
        <Group title="Twoja praca" className="mt-2">
            {memberships.map((school, index) => (
                <NavRow
                    key={school.uuid}
                    icon={Briefcase}
                    label={school.schoolName}
                    description="Otwórz panel pracy"
                    onPress={() => router.push('/praca')}
                    last={index === memberships.length - 1}
                />
            ))}
        </Group>
    );
}
