import { View } from 'react-native';

import { Badge, Card, Text } from '@/components/ui';
import { formatDate } from '@/lib/date';

import { type StudentDetail } from './api';
import {
    countBlockingFormalities,
    documentStatus,
    sortFormalities,
} from './formalities';

/**
 * The learner's paperwork, as staff standing next to them reads it.
 *
 * Ordered by what needs doing rather than by document type: a missing PKK is why
 * somebody opened this, and an accepted medical certificate is not. The count in
 * the header is required documents only, so a complete file does not look
 * incomplete because an optional attachment is absent.
 */
export function FormalitiesCard({ student }: { student: StudentDetail }) {
    if (student.documents.length === 0) {
        return (
            <Card className="gap-2">
                <Text weight="bold">Formalności</Text>
                <Text className="text-dense text-muted-foreground">
                    Ten kurs nie ma jeszcze żadnych dokumentów.
                </Text>
            </Card>
        );
    }

    const documents = sortFormalities(student.documents);
    const blocking = countBlockingFormalities(student.documents);

    return (
        <Card className="gap-3">
            <View className="flex-row items-center justify-between gap-3">
                <Text weight="bold">Formalności</Text>
                {blocking > 0 ? (
                    <Badge variant="warning">{`W drodze: ${blocking}`}</Badge>
                ) : (
                    <Badge variant="success">Komplet</Badge>
                )}
            </View>

            {documents.map((document) => {
                const status = documentStatus(document.status);
                return (
                    <View key={document.uuid} className="gap-1">
                        <View className="flex-row items-start justify-between gap-3">
                            <Text className="flex-1 text-dense">
                                {document.typeLabel}
                                {document.required ? '' : ' (opcjonalny)'}
                            </Text>
                            <Badge variant={status.tone}>{status.label}</Badge>
                        </View>
                        {document.note && (
                            <Text className="text-caption text-muted-foreground">
                                {document.note}
                            </Text>
                        )}
                        {document.verifiedAt && (
                            <Text className="text-caption text-muted-foreground">
                                {`Sprawdzony ${formatDate(document.verifiedAt)}${
                                    document.verifiedByName
                                        ? ` przez ${document.verifiedByName}`
                                        : ''
                                }`}
                            </Text>
                        )}
                    </View>
                );
            })}

            <Text className="text-caption text-muted-foreground">
                Skany i akceptację dokumentów prowadzi się w panelu na
                komputerze.
            </Text>
        </Card>
    );
}
