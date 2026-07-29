import { View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { Check, CircleDashed, FileText } from 'lucide-react-native';

import { Badge, Card, QueryState, Screen, Text } from '@/components/ui';
import {
    DOCUMENT_STATUS,
    fetchCourseReadiness,
    outstandingDocuments,
    type CourseDocument,
    type CourseReadinessItem,
} from '@/features/courses/readiness';
import { formatDate } from '@/lib/date';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

/**
 * "Formalności" — what the course still needs from the learner.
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
            <Stack.Screen
                options={{ headerShown: true, title: 'Formalności' }}
            />

            <QueryState
                isLoading={isLoading}
                isError={!!error}
                onRetry={refetch}
                errorText="Nie udało się wczytać formalności."
            >
                {readiness ? (
                    <View className="gap-6">
                        <Card className="gap-2">
                            <View className="flex-row items-center justify-between gap-2">
                                <Text weight="bold">Gotowość do egzaminu</Text>
                                <Badge
                                    variant={
                                        readiness.practicalExamReady
                                            ? 'success'
                                            : 'pending'
                                    }
                                >
                                    {readiness.badgeLabel}
                                </Badge>
                            </View>
                            <Text className="text-sm text-muted-foreground">
                                {outstanding.length > 0
                                    ? `${outstanding.length} ${documentWord(outstanding.length)} czeka na Ciebie.`
                                    : 'Ze strony dokumentów nic Cię nie blokuje.'}
                            </Text>
                            {readiness.pkkNumber ? (
                                <Text className="text-sm text-muted-foreground">
                                    Numer PKK: {readiness.pkkNumber}
                                </Text>
                            ) : null}
                        </Card>

                        {outstanding.length > 0 ? (
                            <Section title="Do dostarczenia">
                                {outstanding.map((document) => (
                                    <DocumentCard
                                        key={document.uuid}
                                        document={document}
                                    />
                                ))}
                            </Section>
                        ) : null}

                        {settled.length > 0 ? (
                            <Section title="Pozostałe dokumenty">
                                {settled.map((document) => (
                                    <DocumentCard
                                        key={document.uuid}
                                        document={document}
                                    />
                                ))}
                            </Section>
                        ) : null}

                        {readiness.items.length > 0 ? (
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
                        ) : null}

                        <Text className="text-sm text-muted-foreground">
                            Dokumenty przyjmuje i akceptuje szkoła. Jeśli coś
                            wymaga poprawy, znajdziesz powód przy dokumencie.
                        </Text>
                    </View>
                ) : null}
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

function DocumentCard({ document }: { document: CourseDocument }) {
    const status = DOCUMENT_STATUS[document.status];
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
                    {document.typeDescription ? (
                        <Text className="text-sm text-muted-foreground">
                            {document.typeDescription}
                        </Text>
                    ) : null}
                    {document.documentNumber ? (
                        <Text className="text-sm text-muted-foreground">
                            Numer: {document.documentNumber}
                        </Text>
                    ) : null}
                    {/* The reason a document came back is the only thing that
                        tells the learner what to fix, so it is never truncated
                        away. */}
                    {document.note ? (
                        <Text className="text-sm text-warning">
                            {document.note}
                        </Text>
                    ) : null}
                    {document.verifiedAt ? (
                        <Text className="text-sm text-muted-foreground">
                            Zweryfikowany: {formatDate(document.verifiedAt)}
                        </Text>
                    ) : null}
                </View>
            </View>
        </Card>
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
                {item.description ? (
                    <Text className="text-sm text-muted-foreground">
                        {item.description}
                    </Text>
                ) : null}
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
