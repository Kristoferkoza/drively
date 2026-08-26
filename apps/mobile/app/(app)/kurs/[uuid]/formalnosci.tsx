import { useState } from 'react';
import { View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
    Camera,
    Check,
    CircleDashed,
    FileText,
    Images,
} from 'lucide-react-native';

import { Badge, Button, Card, QueryState, Screen, Text } from '@/components/ui';
import {
    captureDocument,
    isTooLarge,
    pickDocumentFromLibrary,
    uploadCourseDocument,
    uploadErrorMessage,
    type PickedDocument,
} from '@/features/courses/documentUpload';
import {
    DOCUMENT_STATUS,
    documentReviewedLabel,
    fetchCourseReadiness,
    outstandingDocuments,
    readinessBadgeLabel,
    type CourseDocument,
    type CourseReadinessItem,
} from '@/features/courses/readiness';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

/**
 * "Formalności", what the course still needs from the learner.
 *
 * The panel shows the same material as a checklist an employee ticks; here it
 * is ordered by whose move it is. What the learner has to do comes first, the
 * rest is history they can scroll to.
 */
export default function CourseFormalitiesScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const {
        data: readiness,
        isLoading,
        error,
        refetch,
    } = useQuery({
        queryKey: ['course-readiness', uuid],
        queryFn: () => fetchCourseReadiness(uuid),
        enabled: Boolean(uuid),
    });

    useAuthErrorSignOut(error);

    const documents = readiness?.documents ?? [];
    const outstanding = outstandingDocuments(documents);
    const settled = documents.filter(
        (document) => !outstanding.includes(document),
    );

    return (
        <Screen scroll className="gap-6 p-6" edges={['bottom']}>
            <Stack.Screen options={{ title: 'Formalności' }} />

            <QueryState
                isLoading={isLoading}
                isError={!!error}
                onRetry={refetch}
                errorText="Nie udało się wczytać formalności."
            >
                {readiness && (
                    <View className="gap-6">
                        <Card className="gap-2">
                            {/* Same wrap-safe row as DocumentCard below: the
                                badge drops to its own line at 320 dp instead
                                of clipping, which matters more now that the
                                pending-review label runs longer than the raw
                                backend text. */}
                            <View className="flex-row flex-wrap items-center gap-2">
                                <Text weight="bold" className="flex-1">
                                    Gotowość do egzaminu
                                </Text>
                                <Badge
                                    variant={
                                        readiness.practicalExamReady
                                            ? 'success'
                                            : 'pending'
                                    }
                                >
                                    {readinessBadgeLabel(readiness)}
                                </Badge>
                            </View>
                            <Text className="text-sm text-muted-foreground">
                                {outstanding.length > 0
                                    ? `${outstanding.length} ${documentWord(outstanding.length)} czeka na Ciebie.`
                                    : 'Ze strony dokumentów nic Cię nie blokuje.'}
                            </Text>
                            {readiness.pkkNumber && (
                                <Text className="text-sm text-muted-foreground">
                                    Numer PKK: {readiness.pkkNumber}
                                </Text>
                            )}
                        </Card>

                        {outstanding.length > 0 && (
                            <Section title="Do dostarczenia">
                                {outstanding.map((document) => (
                                    <DocumentCard
                                        key={document.uuid}
                                        document={document}
                                        courseUuid={uuid}
                                        canUpload
                                    />
                                ))}
                            </Section>
                        )}

                        {settled.length > 0 && (
                            <Section title="Pozostałe dokumenty">
                                {settled.map((document) => (
                                    <DocumentCard
                                        key={document.uuid}
                                        document={document}
                                        courseUuid={uuid}
                                    />
                                ))}
                            </Section>
                        )}

                        {readiness.items.length > 0 && (
                            <Section title="Lista gotowości">
                                <Card className="gap-4">
                                    {readiness.items
                                        .filter(
                                            (item) =>
                                                item.status !== 'NOT_REQUIRED',
                                        )
                                        .map((item) => (
                                            <ReadinessRow
                                                key={item.key}
                                                item={item}
                                            />
                                        ))}
                                </Card>
                            </Section>
                        )}

                        <Text className="text-sm text-muted-foreground">
                            Dokumenty przyjmuje i akceptuje szkoła. Jeśli coś
                            wymaga poprawy, znajdziesz powód przy dokumencie.
                        </Text>
                    </View>
                )}
            </QueryState>
        </Screen>
    );
}

function Section({
    title,
    children,
}: {
    title: string;
    children: React.ReactNode;
}) {
    return (
        <View className="gap-3">
            <Text weight="bold">{title}</Text>
            {children}
        </View>
    );
}

function DocumentCard({
    document,
    courseUuid,
    canUpload = false,
}: {
    document: CourseDocument;
    courseUuid: string;
    canUpload?: boolean;
}) {
    const status = DOCUMENT_STATUS[document.status];
    const reviewedLabel = documentReviewedLabel(document);
    const colors = useThemeColors();

    return (
        <Card className="gap-2">
            <View className="flex-row items-start gap-3">
                <FileText size={18} color={colors['muted-foreground']} />
                <View className="flex-1 gap-1">
                    <View className="flex-row flex-wrap items-center gap-2">
                        <Text weight="bold" className="flex-1">
                            {document.typeLabel}
                        </Text>
                        <Badge variant={status.variant}>{status.label}</Badge>
                    </View>
                    {document.typeDescription && (
                        <Text className="text-sm text-muted-foreground">
                            {document.typeDescription}
                        </Text>
                    )}
                    {document.documentNumber && (
                        <Text className="text-sm text-muted-foreground">
                            Numer: {document.documentNumber}
                        </Text>
                    )}
                    {/* The reason a document came back is the only thing that
                        tells the learner what to fix, so it is never truncated
                        away. */}
                    {document.note && (
                        <Text className="text-sm text-warning">
                            {document.note}
                        </Text>
                    )}
                    {reviewedLabel && (
                        <Text className="text-sm text-muted-foreground">
                            {reviewedLabel}
                        </Text>
                    )}
                </View>
            </View>

            {canUpload && (
                <DocumentUpload
                    courseUuid={courseUuid}
                    documentUuid={document.uuid}
                />
            )}
        </Card>
    );
}

/**
 * Camera-or-gallery upload for one document.
 *
 * The camera comes first because that is the whole point of doing this on a
 * phone: the certificate is on the table, not in a folder. The size check runs
 * before the request, since a rejected upload still spends one of the learner's
 * throttled attempts.
 */
function DocumentUpload({
    courseUuid,
    documentUuid,
}: {
    courseUuid: string;
    documentUuid: string;
}) {
    const queryClient = useQueryClient();
    const colors = useThemeColors();
    const [error, setError] = useState<string | null>(null);

    const mutation = useMutation({
        mutationFn: (document: PickedDocument) =>
            uploadCourseDocument({ courseUuid, documentUuid, document }),
        onSuccess: () =>
            queryClient.invalidateQueries({
                queryKey: ['course-readiness', courseUuid],
            }),
        onError: (uploadError) => setError(uploadErrorMessage(uploadError)),
    });

    const send = async (pick: () => Promise<PickedDocument | null>) => {
        setError(null);
        try {
            const document = await pick();
            if (!document) return;
            if (isTooLarge(document)) {
                setError(
                    'Zdjęcie jest za duże (limit to 10 MB). Zrób je z mniejszej odległości albo wybierz inny plik.',
                );
                return;
            }
            mutation.mutate(document);
        } catch (pickError) {
            setError(uploadErrorMessage(pickError));
        }
    };

    return (
        <View className="gap-2">
            <View className="flex-row flex-wrap gap-2">
                <Button
                    size="sm"
                    onPress={() => void send(captureDocument)}
                    loading={mutation.isPending}
                    accessibilityLabel="Zrób zdjęcie dokumentu"
                >
                    Zrób zdjęcie
                </Button>
                <Button
                    size="sm"
                    variant="outline"
                    onPress={() => void send(pickDocumentFromLibrary)}
                    disabled={mutation.isPending}
                    accessibilityLabel="Wybierz dokument z galerii"
                >
                    Wybierz z galerii
                </Button>
            </View>
            <View className="flex-row items-center gap-2">
                <Camera size={14} color={colors['muted-foreground']} />
                <Images size={14} color={colors['muted-foreground']} />
                <Text className="flex-1 text-xs text-muted-foreground">
                    JPG, PNG lub WEBP, do 10 MB. Szkoła sprawdzi dokument po
                    wysłaniu.
                </Text>
            </View>
            {error && (
                <Text
                    className="text-sm text-destructive"
                    accessibilityRole="alert"
                >
                    {error}
                </Text>
            )}
        </View>
    );
}

function ReadinessRow({ item }: { item: CourseReadinessItem }) {
    const colors = useThemeColors();
    const done = item.status === 'COMPLETED';

    return (
        <View className="flex-row items-start gap-3">
            {done ? (
                <Check size={18} color={colors.success} />
            ) : (
                <CircleDashed size={18} color={colors['muted-foreground']} />
            )}
            <View className="flex-1 gap-0.5">
                <Text className={done ? 'text-muted-foreground' : undefined}>
                    {item.label}
                </Text>
                {item.description && (
                    <Text className="text-sm text-muted-foreground">
                        {item.description}
                    </Text>
                )}
            </View>
        </View>
    );
}

const documentWord = (count: number): string => {
    if (count === 1) return 'dokument';
    const rest = count % 10;
    const teens = count % 100;
    if (rest >= 2 && rest <= 4 && (teens < 12 || teens > 14))
        return 'dokumenty';
    return 'dokumentów';
};
