import { View } from 'react-native';

import { Badge, Card, Heading, Text } from '@/components/ui';
import { formatDayHeader } from '@/lib/date';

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
 * check them; the closing outcome sits at the bottom, since it only exists once
 * the lesson is over.
 */
export function LessonDetail({ lesson }: { lesson: SchoolLesson }) {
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
