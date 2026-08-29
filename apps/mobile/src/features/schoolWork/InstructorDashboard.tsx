import { type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';

import { ChevronRight } from 'lucide-react-native';

import { Button, Card, Heading, Text } from '@/components/ui';
import { formatDate } from '@/lib/date';
import { useThemeColors } from '@/theme/useThemeColors';

import { type DashboardLesson, type SchoolDashboard } from './dashboardApi';

// Instructor "your day" block on the school-work home: today's scheduled lessons
// and past lessons still awaiting completion. Both are backend-capped at 6 and
// rendered as lists (not totals).
export function InstructorDashboard({ data }: { data: SchoolDashboard }) {
    return (
        <View className="gap-4">
            <Heading className="text-section">Twój grafik</Heading>

            <LessonGroup
                title="Dzisiejsze jazdy"
                lessons={data.myTodayLessons}
                emptyText="Brak jazd na dziś."
            />

            {/* "Do rozliczenia" matches the lesson list's own name for this
                exact query (status=SCHEDULED, scope=past - see
                LESSON_FILTERS in lessonFilters.ts). "Do uzupełnienia" is
                already taken by the documentation-signature queue one tap
                away ("Wszystkie jazdy i rozliczenia" -> that NavRow), so
                reusing it here made two different backlogs read as one. */}
            {data.myPendingLessons.length > 0 && (
                <LessonGroup
                    title="Do rozliczenia"
                    lessons={data.myPendingLessons}
                    showDate
                />
            )}

            {/* The backend caps both groups at 6, so this is the only way to
                see the rest - and the only place that says there is a rest. */}
            <Button
                variant="outline"
                size="sm"
                onPress={() => router.push('/szkola/jazdy')}
            >
                Wszystkie jazdy i rozliczenia
            </Button>
        </View>
    );
}

function LessonGroup({
    title,
    lessons,
    emptyText,
    showDate = false,
}: {
    title: string;
    lessons: DashboardLesson[];
    emptyText?: string;
    showDate?: boolean;
}) {
    let body: ReactNode = null;
    if (lessons.length > 0) {
        body = lessons.map((lesson) => (
            <LessonRow key={lesson.uuid} lesson={lesson} showDate={showDate} />
        ));
    } else if (emptyText) {
        body = (
            <Text className="text-dense text-muted-foreground">
                {emptyText}
            </Text>
        );
    }

    return (
        <View className="gap-2">
            <Text
                weight="bold"
                className="text-dense uppercase text-muted-foreground"
            >
                {title}
            </Text>
            {body}
        </View>
    );
}

function LessonRow({
    lesson,
    showDate,
}: {
    lesson: DashboardLesson;
    showDate: boolean;
}) {
    const colors = useThemeColors();
    // "HH:MM:SS" -> "HH:MM".
    const start = lesson.startTime.slice(0, 5);
    const end = lesson.endTime.slice(0, 5);

    // The whole card opens the lesson: the row is what the thumb aims at, and
    // the student's phone number lives one screen away.
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Jazda ${start}, ${lesson.studentName}`}
            onPress={() => router.push(`/szkola/jazda/${lesson.uuid}`)}
            className="active:opacity-70"
        >
            <Card className="flex-row items-center gap-3">
                <View className="items-center">
                    {showDate && (
                        <Text className="text-caption text-muted-foreground">
                            {formatDate(lesson.date)}
                        </Text>
                    )}
                    <Text weight="bold" className="text-dense">
                        {start}
                    </Text>
                    <Text className="text-caption text-muted-foreground">
                        {end}
                    </Text>
                </View>

                <View className="flex-1 gap-0.5">
                    <Text weight="bold">{lesson.studentName}</Text>
                    <Text className="text-dense text-muted-foreground">
                        {`kat. ${lesson.category} · ${lesson.topicLabel}`}
                    </Text>
                </View>

                <ChevronRight size={20} color={colors['muted-foreground']} />
            </Card>
        </Pressable>
    );
}
