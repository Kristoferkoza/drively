import { Linking, View } from 'react-native';

import { Button, Card, Text } from '@/components/ui';

import { type SchoolLesson } from './api';

/**
 * Student contact actions.
 *
 * This is the reason an instructor opens a lesson on a phone rather than in the
 * panel: the learner is ten minutes late and the number has to be one tap away.
 * The number is shown on the button, so it is still readable when the dialer
 * cannot be opened at all.
 */
export function LessonContactCard({ lesson }: { lesson: SchoolLesson }) {
    const hasContact = !!lesson.studentPhone || !!lesson.studentEmail;

    return (
        <Card className="gap-3">
            <View className="gap-0.5">
                <Text weight="bold">{lesson.studentName}</Text>
                <Text className="text-sm text-muted-foreground">
                    {lesson.sourceType === 'driving_hour_balance'
                        ? lesson.serviceName || 'Saldo godzin'
                        : `Kurs kat. ${lesson.category}`}
                </Text>
            </View>

            {lesson.studentPhone ? (
                <Button
                    variant="outline"
                    size="sm"
                    onPress={() => call(lesson.studentPhone)}
                >
                    {`Zadzwoń: ${lesson.studentPhone}`}
                </Button>
            ) : null}

            {lesson.studentEmail ? (
                <Button
                    variant="outline"
                    size="sm"
                    onPress={() =>
                        void Linking.openURL(`mailto:${lesson.studentEmail}`)
                    }
                >
                    {`Napisz: ${lesson.studentEmail}`}
                </Button>
            ) : null}

            {hasContact ? null : (
                <Text className="text-sm text-muted-foreground">
                    Kursant nie ma zapisanych danych kontaktowych.
                </Text>
            )}
        </Card>
    );
}

function call(phone: string) {
    void Linking.openURL(`tel:${phone.replace(/\s/g, '')}`);
}
