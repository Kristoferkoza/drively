import { Pressable, View } from 'react-native';
import { router } from 'expo-router';

import { ChevronRight } from 'lucide-react-native';

import { Badge, Card, Text } from '@/components/ui';
import { formatDate } from '@/lib/date';
import { useThemeColors } from '@/theme/useThemeColors';

import { type SchoolLessonRow } from './listApi';
import { formatLessonTime, getLessonStatusBadge } from './status';

/**
 * One lesson in the list.
 *
 * The date is always shown, unlike on the home screen where the group header
 * already says "today": this list spans weeks, and a bare "09:00" would be
 * unreadable across them.
 */
export function LessonListRow({ lesson }: { lesson: SchoolLessonRow }) {
    const colors = useThemeColors();
    const badge = getLessonStatusBadge(lesson.status);

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Jazda ${formatDate(lesson.date)}, ${
                lesson.studentName
            }`}
            onPress={() => router.push(`/szkola/jazda/${lesson.uuid}`)}
            className="active:opacity-70"
        >
            <Card className="flex-row items-center gap-3">
                <View className="items-center">
                    <Text className="text-caption text-muted-foreground">
                        {formatDate(lesson.date)}
                    </Text>
                    <Text weight="bold" className="text-dense">
                        {formatLessonTime(lesson.startTime)}
                    </Text>
                    <Text className="text-caption text-muted-foreground">
                        {formatLessonTime(lesson.endTime)}
                    </Text>
                </View>

                <View className="flex-1 gap-1">
                    <Text weight="bold">{lesson.studentName}</Text>
                    <Text className="text-dense text-muted-foreground">
                        {`kat. ${lesson.category} · ${lesson.topicLabel}`}
                    </Text>
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                </View>

                <ChevronRight size={20} color={colors['muted-foreground']} />
            </Card>
        </Pressable>
    );
}
