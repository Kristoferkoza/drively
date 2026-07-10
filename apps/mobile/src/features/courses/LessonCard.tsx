import { View } from 'react-native';

import { Card, Text } from '@/components/ui';
import tokens from '@/theme/tokens.json';

import { type CourseLesson, type LessonTone } from './api';

// The backend hands us a semantic tone per lesson; map it to the token palette.
const TONE_COLOR: Record<LessonTone, string> = {
    primary: tokens.colors.primary,
    secondary: tokens.colors.secondary,
    success: tokens.colors.success,
    warning: tokens.colors.warning,
    destructive: tokens.colors.destructive,
    muted: tokens.colors['muted-foreground'],
    info: tokens.colors.info,
};

export function LessonCard({ lesson }: { lesson: CourseLesson }) {
    return (
        <Card className="gap-1">
            <View className="flex-row items-center justify-between gap-2">
                <Text weight="bold" className="text-sm">
                    {lesson.startTime}–{lesson.endTime}
                </Text>
                {lesson.statusLabel ? (
                    <View className="flex-row items-center gap-1.5">
                        <View
                            className="h-2 w-2 rounded-full"
                            style={{
                                backgroundColor: TONE_COLOR[lesson.tone],
                            }}
                        />
                        <Text className="text-xs text-muted-foreground">
                            {lesson.statusLabel}
                        </Text>
                    </View>
                ) : null}
            </View>

            <Text weight="bold">{lesson.title}</Text>

            {lesson.subtitle ? (
                <Text className="text-sm text-muted-foreground">
                    {lesson.subtitle}
                </Text>
            ) : null}

            {lesson.instructorName ? (
                <Text className="text-sm text-muted-foreground">
                    Instruktor: {lesson.instructorName}
                </Text>
            ) : null}

            {lesson.vehicleName ? (
                <Text className="text-sm text-muted-foreground">
                    Pojazd: {lesson.vehicleName}
                </Text>
            ) : null}

            {lesson.note ? (
                <Text className="text-sm text-muted-foreground">
                    {lesson.note}
                </Text>
            ) : null}
        </Card>
    );
}
