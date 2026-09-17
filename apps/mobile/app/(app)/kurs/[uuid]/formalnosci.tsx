import { View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { Check, CircleDashed, FileCheck } from 'lucide-react-native';

import {
    EmptyState,
    Group,
    QueryState,
    Row,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import {
    DOCUMENT_STATUS,
    documentReviewedLabel,
    fetchCourseReadiness,
    outstandingDocuments,
    readinessBadgeLabel,
    visibleReadinessItems,
    type CourseDocument,
    type CourseReadiness,
    type CourseReadinessItem,
} from '@/features/courses/readiness';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/date';
import { plural } from '@/lib/plural';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

// The panel shows this material as a checklist an employee ticks. Here it is
// ordered by whose move it is: what the learner still owes comes first, the
// rest is history they can scroll to.
export default function CourseFormalitiesScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const {
        data: readiness,
        isLoading,
        error,
        refetch,
    } = useQuery({
        queryKey: keys.courses.readiness(uuid),
        queryFn: () => fetchCourseReadiness(uuid),
        enabled: Boolean(uuid),
    });

    useAuthErrorSignOut(error);

    const documents = readiness?.documents ?? [];
    const outstanding = outstandingDocuments(documents);
    const settled = documents.filter(
        (document) => !outstanding.includes(document),
    );
    const checklist = readiness ? visibleReadinessItems(readiness.items) : [];

    return (
        // The native stack header owns the top inset, so only guard the bottom.
        <Screen scroll edges={['bottom']} className="pb-6" onRefresh={refetch}>
            <Stack.Screen options={{ title: 'Formalności' }} />

            <QueryState
                skeleton="detail"
                loadingLabel="Wczytuję formalności"
                isLoading={isLoading}
                isError={!!error}
                onRetry={refetch}
                errorText="Nie udało się wczytać formalności."
            >
                {readiness && (
                    <View>
                        <ScreenHeader
                            // No plate: the object is a set of documents and no
                            // letter here means anything. The licence category
                            // sits one screen up, on the plate that earns it.
                            eyebrow="Dokumenty kursu"
                            title={headline(outstanding.length)}
                            stats={headerStats(readiness, outstanding.length)}
                        />

                        {documents.length === 0 ? (
                            <EmptyState
                                icon={FileCheck}
                                title="Brak dokumentów"
                                description="Szkoła nie prosi Cię o nic do dostarczenia. Gdy to się zmieni, dokumenty pojawią się tutaj."
                            />
                        ) : (
                            <>
                                {outstanding.length > 0 && (
                                    <>
                                        <Group title="Twoja kolej">
                                            {outstanding.map(
                                                (document, index) => (
                                                    <DocumentRow
                                                        key={document.uuid}
                                                        document={document}
                                                        last={
                                                            index ===
                                                            outstanding.length -
                                                                1
                                                        }
                                                    />
                                                ),
                                            )}
                                        </Group>
                                        {/* One fact about the whole group, not a
                                            line under every row. */}
                                        <Text className="px-5 pt-2 text-caption text-muted-foreground">
                                            Dokumenty zanosisz do biura szkoły.
                                            Szkoła odnotuje je, gdy je dostanie.
                                        </Text>
                                    </>
                                )}

                                {settled.length > 0 && (
                                    <Group title="Pozostałe dokumenty">
                                        {settled.map((document, index) => (
                                            <DocumentRow
                                                key={document.uuid}
                                                document={document}
                                                last={
                                                    index === settled.length - 1
                                                }
                                            />
                                        ))}
                                    </Group>
                                )}
                            </>
                        )}

                        {/* Both verdicts travel in this payload and only the
                            practical one was ever read, so a learner whose
                            theory already clears could not tell that from a
                            learner blocked on both. */}
                        <Group title="Gotowość do egzaminu">
                            <Row
                                label="Egzamin teoretyczny"
                                value={examReadyLabel(
                                    readiness.theoryExamReady,
                                )}
                            />
                            <Row
                                label="Egzamin praktyczny"
                                value={examReadyLabel(
                                    readiness.practicalExamReady,
                                )}
                                last
                            />
                        </Group>

                        {checklist.length > 0 && (
                            <Group title="Lista gotowości">
                                {checklist.map((item, index) => (
                                    <ChecklistRow
                                        key={item.key}
                                        item={item}
                                        last={index === checklist.length - 1}
                                    />
                                ))}
                            </Group>
                        )}

                        <Text className="px-5 pt-5 text-caption text-muted-foreground">
                            Dokumenty przyjmuje i akceptuje szkoła. Jeśli coś
                            wymaga poprawy, znajdziesz powód przy dokumencie.
                        </Text>
                    </View>
                )}
            </QueryState>
        </Screen>
    );
}

// The count is `outstandingDocuments`, never "not accepted yet": a document in
// review is not the learner's move, so calling it missing would be wrong.
function headline(outstandingCount: number): string {
    if (outstandingCount === 0) return 'Nic na Ciebie nie czeka';

    const noun = plural(
        outstandingCount,
        'dokument',
        'dokumenty',
        'dokumentów',
    );
    return `${outstandingCount} ${noun} do dostarczenia`;
}

// "Dostarczone" counts required documents only, as the staff card does, so an
// optional document cannot make a complete file look incomplete. The PKK
// number sits with the numbers: it is the string read out at the exam centre.
function headerStats(
    readiness: CourseReadiness,
    outstandingCount: number,
): { label: string; value: string }[] {
    const required = readiness.documents.filter(
        (document) => document.required,
    );
    const stats = [
        { label: 'Gotowość', value: readinessBadgeLabel(readiness) },
    ];

    if (required.length > 0) {
        stats.unshift({
            label: 'Dostarczone',
            value: `${required.length - outstandingCount} z ${required.length}`,
        });
    }
    if (readiness.pkkNumber) {
        stats.push({ label: 'Numer PKK', value: readiness.pkkNumber });
    }
    return stats;
}

const examReadyLabel = (ready: boolean): string =>
    ready ? 'Wymagania spełnione' : 'Jeszcze nie';

// A Polish document number reads as "123/2026", which is also what a date looks
// like in the same tabular slot, so the prefix stays.
const documentNumberLabel = (document: CourseDocument): string =>
    document.documentNumber ? `nr ${document.documentNumber}` : '';

// The value is the most specific thing the school recorded: its filed number, else
// the day it was looked at, else the state alone. The note gets its own line,
// because this screen is the only place a learner ever sees it.
function DocumentRow({
    document,
    last = false,
}: {
    document: CourseDocument;
    last?: boolean;
}) {
    const status = DOCUMENT_STATUS[document.status];
    const reviewedLabel = documentReviewedLabel(document);
    const fact =
        documentNumberLabel(document) ||
        (document.verifiedAt ? formatDate(document.verifiedAt) : '');
    const hasDetail = Boolean(document.note) || Boolean(reviewedLabel);

    const row = (
        <Row
            label={document.typeLabel}
            value={fact || status.label}
            hint={fact ? status.label.toLowerCase() : undefined}
            // A document waiting on the learner must not read as settled, and an
            // optional one can still come back for correction.
            danger={status.actionable}
            // The separator belongs under the whole entry, so a row carrying a
            // reason does not draw a line between itself and that reason.
            last={last || hasDetail}
        />
    );

    if (!hasDetail) return row;

    return (
        <View className={cn(!last && 'border-b border-border')}>
            {row}
            {document.note && (
                <Text className="px-5 pb-3 text-dense">{document.note}</Text>
            )}
            {reviewedLabel && (
                <Text
                    className="px-5 pb-3 text-caption text-muted-foreground"
                    style={{ fontVariant: ['tabular-nums'] }}
                >
                    {reviewedLabel}
                </Text>
            )}
        </View>
    );
}

// The state is spelled out beside the tick: a checklist read in greyscale still
// has to say which line is done.
function ChecklistRow({
    item,
    last = false,
}: {
    item: CourseReadinessItem;
    last?: boolean;
}) {
    const colors = useThemeColors();
    const done = item.status === 'COMPLETED';

    return (
        <View
            className={cn(
                'min-h-[44px] flex-row items-start gap-3 px-5 py-3',
                !last && 'border-b border-border',
            )}
        >
            {done ? (
                <Check size={18} color={colors.success} />
            ) : (
                <CircleDashed size={18} color={colors['muted-foreground']} />
            )}
            <View className="flex-1 gap-0.5">
                <Text
                    className={cn(
                        'text-dense',
                        done && 'text-muted-foreground',
                    )}
                >
                    {item.label}
                </Text>
                {item.description && (
                    <Text className="text-caption text-muted-foreground">
                        {item.description}
                    </Text>
                )}
            </View>
            <Text
                className={cn('text-caption', done && 'text-muted-foreground')}
            >
                {done ? 'Zrobione' : 'Do zrobienia'}
            </Text>
        </View>
    );
}
