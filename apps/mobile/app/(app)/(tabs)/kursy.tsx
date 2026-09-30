import { View } from 'react-native';
import { router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { BookOpen } from 'lucide-react-native';

import {
    Badge,
    EmptyState,
    Group,
    NavRow,
    ProgressBar,
    QueryState,
    Screen,
    ScreenHeader,
    Text,
    mapRows,
} from '@/components/ui';
import { fetchMyCourses, type MyCourse } from '@/features/courses/api';
import { describeNextLesson } from '@/features/courses/nextLesson';
import { COURSE_STATUS } from '@/features/courses/status';
import { formatPracticeAmount } from '@/features/lessons/status';
import { plural } from '@/lib/plural';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { courseRoutes } from '@/lib/routes';

/** Rows, not cards: they make a second course comparable, which is why this screen exists. */
export default function CoursesScreen() {
    const {
        data: courses,
        isLoading,
        error,
        refetch,
    } = useQuery({ queryKey: keys.courses.list, queryFn: fetchMyCourses });

    useAuthErrorSignOut(error);

    const list = courses ?? [];
    const active = list.filter((course) => course.status === 'ACTIVE').length;

    return (
        // A tab screen owns the top inset: the bar hides the navigator header.
        <Screen scroll edges={['top']} className="pb-6" onRefresh={refetch}>
            <ScreenHeader
                title="Moje kursy"
                stats={
                    courses
                        ? [
                              {
                                  label: 'Wszystkie',
                                  value: String(list.length),
                              },
                              // Only worth a column when it says something the
                              // count above does not.
                              ...(active !== list.length
                                  ? [
                                        {
                                            label: 'Aktywne',
                                            value: String(active),
                                        },
                                    ]
                                  : []),
                          ]
                        : []
                }
            />

            <QueryState
                skeleton="list"
                loadingLabel="Wczytuję kursy"
                isLoading={isLoading}
                isError={!!error}
                onRetry={refetch}
                errorText="Nie udało się wczytać kursów."
            >
                {list.length > 0 ? (
                    <Group>
                        {mapRows(list, (course, { last }) => (
                            <CourseRow
                                key={course.uuid}
                                course={course}
                                last={last}
                            />
                        ))}
                    </Group>
                ) : (
                    <View className="px-5 pt-6">
                        <EmptyState
                            icon={BookOpen}
                            title="Brak kursów"
                            description="Kurs pojawi się tutaj, gdy szkoła wpisze Twój zapis. Jeśli zapis już był, a kursu nie widzisz, odezwij się do swojej szkoły."
                        />
                    </View>
                )}
            </QueryState>
        </Screen>
    );
}

/** A chip on every row carries no information: the same status everywhere is the rule, and it recedes. */
function CourseRow({ course, last }: { course: MyCourse; last: boolean }) {
    const title = course.courseLabel?.trim() || `Kategoria ${course.category}`;
    const { done, required } = course.progress.practice;
    const status = COURSE_STATUS[course.status];
    const unread = course.chatUnreadCount;
    const nextLesson = describeNextLesson(course);
    const badges = (
        <>
            {course.status !== 'ACTIVE' && (
                <Badge variant={status.variant}>{status.label}</Badge>
            )}
            {unread > 0 && (
                <Badge variant="warning">
                    {`${unread} ${plural(unread, 'nowa', 'nowe', 'nowych')}`}
                </Badge>
            )}
        </>
    );

    return (
        <NavRow
            label={title}
            badge={
                course.status !== 'ACTIVE' || unread > 0 ? badges : undefined
            }
            accessibilityLabel={
                unread > 0
                    ? `Otwórz kurs ${title}, nieprzeczytane wiadomości: ${unread}`
                    : `Otwórz kurs ${title}`
            }
            onPress={() =>
                router.push(courseRoutes.detail.format({ uuid: course.uuid }))
            }
            last={last}
        >
            <Text className="text-caption text-muted-foreground">
                {`${course.school.name}, ${course.school.city}`}
            </Text>

            <View className="gap-1 pt-1">
                <Text
                    className="text-caption text-muted-foreground"
                    style={{ fontVariant: ['tabular-nums'] }}
                >
                    {/* Half-hour steps are the norm, and a raw JS number
                        writes them with a decimal point in the middle of
                        Polish copy. */}
                    {`Jazdy: ${formatPracticeAmount(done)} z ${formatPracticeAmount(
                        required,
                    )} godzin`}
                </Text>
                <ProgressBar done={done} total={required} />
            </View>

            {nextLesson && (
                <Text
                    className="text-caption text-muted-foreground"
                    style={{ fontVariant: ['tabular-nums'] }}
                >
                    {`Najbliższa jazda: ${nextLesson}`}
                </Text>
            )}
        </NavRow>
    );
}
