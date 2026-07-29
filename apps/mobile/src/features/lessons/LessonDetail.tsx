import { View } from 'react-native';
import { router } from 'expo-router';

import { Badge, Button, Card, Heading, Text } from '@/components/ui';
import { formatDayHeader } from '@/lib/date';

import { LessonCloseCard } from './LessonCloseCard';
import { LessonContactCard } from './LessonContactCard';
import { type SchoolLesson } from './api';
import { getLessonOutcome } from './lessonOutcome';
import {
    formatLessonTime,
    formatPracticeUnits,
    getLessonStatusBadge,
} from './status';

/**
 * One lesson, in the order an instructor needs it: when, with whom, then the
 * rest. The times come first and large, because the screen is usually opened to
 * check them; closing the lesson sits at the bottom, after the details it is
 * based on, and only while the lesson is still open.
 */
export function LessonDetail({
    lesson,
    schoolUuid,
}: {
    lesson: SchoolLesson;
    schoolUuid: string;
}) {
    const badge = getLessonStatusBadge(lesson.status);
    const outcome = getLessonOutcome(lesson);
    const meetingPoint = lesson.startLocation || 'Miejsce nieustalone';

    return (
        <View className="gap-4">
            <Card className="gap-2">
                <Badge variant={badge.variant}>{badge.label}</Badge>
                <Heading className="text-2xl">
                    {`${formatLessonTime(lesson.startTime)}–${formatLessonTime(
                        lesson.endTime,
                    )}`}
                </Heading>
                <Text className="text-sm text-muted-foreground">
                    {`${formatDayHeader(lesson.date)} · ${formatPracticeUnits(
                        lesson.practiceUnits,
                    )}`}
                </Text>
            </Card>

            <LessonContactCard lesson={lesson} />

            <Card className="gap-2">
                <Text weight="bold">Szczegóły jazdy</Text>
                <DetailRow label="Temat" value={lesson.topicLabel} />
                <DetailRow label="Kategoria" value={lesson.category} />
                <DetailRow label="Instruktor" value={lesson.instructorName} />
                <DetailRow label="Pojazd" value={lesson.vehicleName} />
                <DetailRow label="Miejsce zbiórki" value={meetingPoint} />
                {lesson.startLocationNote ? (
                    <Text className="text-sm text-muted-foreground">
                        {lesson.startLocationNote}
                    </Text>
                ) : null}
            </Card>

            <LessonCloseCard lesson={lesson} schoolUuid={schoolUuid} />

            {/* The card exists only once the lesson is closed - the backend
                creates the official entry at completion, so offering it earlier
                would open an empty screen. */}
            {lesson.status === 'completed' ? (
                <Button
                    variant="outline"
                    onPress={() =>
                        router.push(`/szkola/dokumentacja/${lesson.uuid}`)
                    }
                >
                    Karta zajęć i podpisy
                </Button>
            ) : null}

            {outcome ? (
                <Card className="gap-1">
                    <Text weight="bold">{outcome.title}</Text>
                    {outcome.byLine ? (
                        <Text className="text-sm text-muted-foreground">
                            {outcome.byLine}
                        </Text>
                    ) : null}
                    {outcome.note ? (
                        <Text className="text-sm">{outcome.note}</Text>
                    ) : null}
                </Card>
            ) : null}
        </View>
    );
}

function DetailRow({ label, value }: { label: string; value: string }) {
    return (
        <View className="flex-row justify-between gap-3">
            <Text className="text-sm text-muted-foreground">{label}</Text>
            <Text className="flex-1 text-right text-sm">{value}</Text>
        </View>
    );
}
