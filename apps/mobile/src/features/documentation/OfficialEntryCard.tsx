import { View } from 'react-native';

import { Badge, Card, DetailRow, Text } from '@/components/ui';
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

            <DetailRow
                fallback="Brak danych"
                label="Kursant"
                value={entry.studentNameSnapshot}
            />
            <DetailRow
                fallback="Brak danych"
                label="Kategoria"
                value={entry.categorySnapshot}
            />
            <DetailRow
                fallback="Brak danych"
                label="Instruktor"
                value={entry.instructorNameSnapshot}
            />
            <DetailRow
                fallback="Brak danych"
                label="Nr ewidencyjny"
                value={entry.instructorRecordNumberSnapshot}
            />
            <DetailRow
                fallback="Brak danych"
                label="Pojazd"
                value={entry.vehicleRegistrationSnapshot}
            />
            <DetailRow
                fallback="Brak danych"
                label="Data zajęć"
                value={entry.lessonDate ? formatDate(entry.lessonDate) : ''}
            />
            <DetailRow
                fallback="Brak danych"
                label="Czas trwania"
                value={
                    entry.durationMinutes ? `${entry.durationMinutes} min` : ''
                }
            />
            <DetailRow
                fallback="Brak danych"
                label="Godziny praktyki"
                value={entry.practiceUnits ? String(entry.practiceUnits) : ''}
            />
        </Card>
    );
}
