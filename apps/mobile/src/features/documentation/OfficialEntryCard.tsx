import { View } from 'react-native';

import { Badge, Card, Text } from '@/components/ui';
import { formatDate } from '@/lib/date';

import { type LessonOfficialEntry } from './api';

/**
 * The official entry as it will be printed.
 *
 * Everything here is a snapshot the backend took when the lesson closed, and
 * none of it is editable on the phone - that is the point of a snapshot. A
 * vehicle sold next month must not silently rewrite what a card from July says
 * was driven.
 */
export function OfficialEntryCard({ entry }: { entry: LessonOfficialEntry }) {
    return (
        <Card className="gap-2">
            <View className="flex-row items-center justify-between gap-2">
                <Text weight="bold">Karta przeprowadzonych zajęć</Text>
                <Badge variant={entry.lockedAt ? 'success' : 'pending'}>
                    {entry.statusLabel}
                </Badge>
            </View>

            <Row label="Kursant" value={entry.studentNameSnapshot} />
            <Row label="Kategoria" value={entry.categorySnapshot} />
            <Row label="Instruktor" value={entry.instructorNameSnapshot} />
            <Row
                label="Nr ewidencyjny"
                value={entry.instructorRecordNumberSnapshot}
            />
            <Row label="Pojazd" value={entry.vehicleRegistrationSnapshot} />
            <Row
                label="Data zajęć"
                value={entry.lessonDate ? formatDate(entry.lessonDate) : ''}
            />
            <Row
                label="Czas trwania"
                value={
                    entry.durationMinutes ? `${entry.durationMinutes} min` : ''
                }
            />
            <Row
                label="Godziny praktyki"
                value={entry.practiceUnits ? String(entry.practiceUnits) : ''}
            />
        </Card>
    );
}

function Row({ label, value }: { label: string; value: string }) {
    return (
        <View className="flex-row justify-between gap-3">
            <Text className="text-sm text-muted-foreground">{label}</Text>
            <Text className="flex-1 text-right text-sm">
                {value || 'Brak danych'}
            </Text>
        </View>
    );
}
