import { Pressable, View, type TextStyle } from 'react-native';
import { router } from 'expo-router';

import { ChevronRight } from 'lucide-react-native';

import { Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/date';
import { schoolRoutes } from '@/lib/routes';
import { useThemeColors } from '@/theme/useThemeColors';

import { type SchoolLessonRow } from './listApi';
import { formatLessonTime, getLessonStatusBadge } from './status';

// The status is a word first and a colour second, so it survives a bad screen
// and a colour-blind reader (DESIGN.md §5).
const STATUS_TEXT: Record<string, string> = {
    success: 'text-success',
    warning: 'text-warning',
    destructive: 'text-destructive',
};

const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

// The date is always shown, unlike on the home screen where the group header says
// today: this list spans weeks. The status is a quiet line rather than a chip,
// because a filtered list is filtered by that very status.
export function LessonListRow({
    lesson,
    last = false,
}: {
    lesson: SchoolLessonRow;
    last?: boolean;
}) {
    const colors = useThemeColors();
    const badge = getLessonStatusBadge(lesson.status);

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Jazda ${formatDate(lesson.date)}, ${
                lesson.studentName
            }. ${badge.label}`}
            onPress={() =>
                router.push(schoolRoutes.lesson.format({ uuid: lesson.uuid }))
            }
            className={cn(
                'flex-row items-center gap-3 px-5 py-3 active:bg-muted',
                !last && 'border-b border-border',
            )}
        >
            {/* Dates and times are scanned down a column rather than read
                (DESIGN.md §5), and fontVariant is a text style: on the View it
                would apply to nothing. */}
            <View className="items-end">
                <Text
                    className="text-caption text-muted-foreground"
                    style={TABULAR}
                >
                    {formatDate(lesson.date)}
                </Text>
                <Text weight="bold" className="text-dense" style={TABULAR}>
                    {formatLessonTime(lesson.startTime)}
                </Text>
                <Text
                    className="text-caption text-muted-foreground"
                    style={TABULAR}
                >
                    {formatLessonTime(lesson.endTime)}
                </Text>
            </View>

            <View className="flex-1 gap-0.5">
                <Text weight="bold">{lesson.studentName}</Text>
                <Text className="text-dense text-muted-foreground">
                    {`kat. ${lesson.category} · ${lesson.topicLabel}`}
                </Text>
                <Text
                    className={cn(
                        'text-caption',
                        STATUS_TEXT[badge.variant] ?? 'text-muted-foreground',
                    )}
                >
                    {badge.label}
                </Text>
            </View>

            <ChevronRight size={20} color={colors['muted-foreground']} />
        </Pressable>
    );
}
