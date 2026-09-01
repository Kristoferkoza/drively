import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, Check, CircleDashed, FileCheck } from 'lucide-react-native';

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
    visibleReadinessItems,
    type CourseDocument,
    type CourseReadiness,
    type CourseReadinessItem,
} from '@/features/courses/readiness';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/date';
import { plural } from '@/lib/plural';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

/**
 * "Formalności", what the course still needs from the learner.
 *
 * The panel shows the same material as a checklist an employee ticks; here it
 * is ordered by whose move it is. What the learner has to do comes first, the
 * rest is history they can scroll to.
 *
 * That order used to exist only in the source. Every document was a card of the
 * same weight carrying its own pair of upload buttons, so seven documents meant
 * seven identical rectangles and fourteen buttons, and a certificate nobody has
 * sent yet ranked no higher than one accepted in March. Now the header answers
 * the question the screen is opened with, and the documents are rows: the ones
 * waiting on the learner come first with one action each, the rest are a line
 * apiece.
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
                            // No plate. The object here is a set of documents,
                            // and no letter on this screen means anything; the
                            // licence category sits one screen up, on the plate
                            // that earns it.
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
                                                    <DocumentTaskRow
                                                        key={document.uuid}
                                                        document={document}
                                                        courseUuid={uuid}
                                                        last={
                                                            index ===
                                                            outstanding.length -
                                                                1
                                                        }
                                                    />
                                                ),
                                            )}
                                        </Group>
                                        {/* The accepted formats and the cap
                                            used to sit under every upload
                                            button, so the same sentence was on
                                            the screen as many times as there
                                            were documents. It is one fact about
                                            the whole group. */}
                                        <Text className="px-5 pt-2 text-caption text-muted-foreground">
                                            Zdjęcie z aparatu albo plik z
                                            galerii. JPG, PNG lub WEBP, do 10
                                            MB.
                                        </Text>
                                    </>
                                )}

                                {settled.length > 0 && (
                                    <Group title="Pozostałe dokumenty">
                                        {settled.map((document, index) => (
                                            <SettledDocumentRow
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

/**
 * The one question this screen is opened with, put where a screen names its
 * object.
 *
 * The count is `outstandingDocuments`, never "documents that are not accepted
 * yet": a document sitting in review is not the learner's move, and calling it
 * missing is the mistake `readinessBadgeLabel` exists to correct.
 */
function headline(outstandingCount: number): string {
    if (outstandingCount === 0) return 'Nic na Ciebie nie czeka';

    const noun = plural(
        outstandingCount,
        'dokument',
        'dokumenty',
        'dokumentów',
    );
    return `${outstandingCount} ${noun} do wysłania`;
}

/**
 * The facts that belong beside the answer.
 *
 * "Dostarczone" counts required documents only, the way the staff-facing card
 * already counts them: an optional attachment nobody asked for must not make a
 * complete file look incomplete. The PKK number used to be the last line of the
 * first card, and it is the one string on this screen a learner gets asked to
 * read out at the exam centre, so it goes where the numbers are.
 */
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

// The state is a word first and a colour second, so a document that came back
// still reads as such in greyscale (DESIGN.md §5).
const STATUS_TEXT: Record<
    'success' | 'warning' | 'destructive' | 'pending',
    string
> = {
    success: 'text-success',
    warning: 'text-warning',
    destructive: 'text-destructive',
    pending: 'text-muted-foreground',
};

/**
 * The number the school filed, prefixed so it cannot be read as a date.
 *
 * A Polish document number looks like "123/2026", which is exactly what a date
 * looks like in the same right-aligned tabular slot. Both document rows spell
 * the prefix, so neither leaves the reader guessing which of the two arrived.
 */
const documentNumberLabel = (document: CourseDocument): string =>
    document.documentNumber ? `nr ${document.documentNumber}` : '';

/**
 * One document the learner still owes, with the single action that settles it.
 *
 * The row itself is the action: tapping it asks camera or gallery in a native
 * sheet, so the choice costs no space until it is being made. A pair of buttons
 * per document meant the chrome grew with the list, and the list is what the
 * learner came to read.
 *
 * The camera comes first because that is the whole point of doing this on a
 * phone: the certificate is on the table, not in a folder. The size check runs
 * before the request, since a rejected upload still spends one of the learner's
 * throttled attempts.
 */
function DocumentTaskRow({
    document,
    courseUuid,
    last = false,
}: {
    document: CourseDocument;
    courseUuid: string;
    last?: boolean;
}) {
    const colors = useThemeColors();
    const queryClient = useQueryClient();
    const [error, setError] = useState<string | null>(null);

    const status = DOCUMENT_STATUS[document.status];
    const reviewedLabel = documentReviewedLabel(document);

    const mutation = useMutation({
        mutationFn: (picked: PickedDocument) =>
            uploadCourseDocument({
                courseUuid,
                documentUuid: document.uuid,
                document: picked,
            }),
        onSuccess: () =>
            queryClient.invalidateQueries({
                queryKey: ['course-readiness', courseUuid],
            }),
        onError: (uploadError) => setError(uploadErrorMessage(uploadError)),
    });

    const send = async (pick: () => Promise<PickedDocument | null>) => {
        setError(null);
        try {
            const picked = await pick();
            if (!picked) return;
            if (isTooLarge(picked)) {
                setError(
                    'Zdjęcie jest za duże (limit to 10 MB). Zrób je z mniejszej odległości albo wybierz inny plik.',
                );
                return;
            }
            mutation.mutate(picked);
        } catch (pickError) {
            setError(uploadErrorMessage(pickError));
        }
    };

    const askHow = () =>
        Alert.alert(document.typeLabel, 'Jak chcesz wysłać ten dokument?', [
            { text: 'Zrób zdjęcie', onPress: () => void send(captureDocument) },
            {
                text: 'Wybierz z galerii',
                onPress: () => void send(pickDocumentFromLibrary),
            },
            { text: 'Anuluj', style: 'cancel' },
        ]);

    // The state and what the document is are two different things, so they are
    // coloured differently: the state carries the tone, the explanation stays
    // muted. Tinting the whole line turned a definition of "Profil Kandydata na
    // Kierowcę" into three lines of alarm red.
    const rest = [documentNumberLabel(document), document.typeDescription]
        .filter(Boolean)
        .join(' · ');
    const detail = [status.label, rest].filter(Boolean).join(' · ');

    return (
        <View className={cn(!last && 'border-b border-border')}>
            <Pressable
                onPress={askHow}
                disabled={mutation.isPending}
                accessibilityRole="button"
                accessibilityLabel={`${document.typeLabel}. ${detail}${
                    document.note ? `. ${document.note}` : ''
                }`}
                accessibilityHint="Wyślij zdjęcie dokumentu albo plik z galerii"
                className="min-h-[56px] flex-row items-start gap-3 px-5 py-3 active:bg-muted"
            >
                {/* No disc behind the icon: DESIGN.md §5 asks for the glyph on
                    its own, and it aligns to the document's name rather than
                    floating against a block that runs several lines. */}
                <View className="mt-0.5">
                    <Camera size={20} color={colors.primary} />
                </View>

                <View className="flex-1 gap-0.5">
                    {/* Nothing in this column is truncated. Document types run
                        long ("Orzeczenie lekarskie o braku przeciwwskazań"),
                        and a name cut at the screen edge is how a learner sends
                        the wrong file. */}
                    <Text weight="bold" className="text-dense">
                        {document.typeLabel}
                    </Text>
                    <Text
                        className="text-caption text-muted-foreground"
                        // The filed number rides in this line, and a number is
                        // scanned rather than read (DESIGN.md §5 point 4).
                        style={{ fontVariant: ['tabular-nums'] }}
                    >
                        <Text
                            className={cn(
                                'text-caption',
                                STATUS_TEXT[status.variant],
                            )}
                        >
                            {status.label}
                        </Text>
                        {rest ? ` · ${rest}` : ''}
                    </Text>
                    {/* The reason a document came back is the only thing that
                        tells the learner what to fix, so it is never truncated
                        away. `SettledDocumentRow` carries the same line, so the
                        reason survives whichever group a document lands in. */}
                    {document.note && (
                        <Text className="text-dense">{document.note}</Text>
                    )}
                    {reviewedLabel && (
                        <Text
                            className="text-caption text-muted-foreground"
                            style={{ fontVariant: ['tabular-nums'] }}
                        >
                            {reviewedLabel}
                        </Text>
                    )}
                </View>

                {/* The action belongs to the whole row, so it stays on the
                    row's centre line however far the reason runs. */}
                <View className="self-center">
                    {mutation.isPending ? (
                        <ActivityIndicator color={colors.primary} />
                    ) : (
                        <Text weight="bold" className="text-dense text-link">
                            {document.status === 'MISSING'
                                ? 'Wyślij'
                                : 'Popraw'}
                        </Text>
                    )}
                </View>
            </Pressable>

            {error && (
                <Text
                    className="px-5 pb-3 text-dense text-destructive"
                    accessibilityRole="alert"
                >
                    {error}
                </Text>
            )}
        </View>
    );
}

/**
 * A document that is not the learner's move, as one line.
 *
 * The value is the most specific thing the school recorded: the number it
 * filed, else the day somebody looked at it, else nothing but the state. The
 * state word rides along as the hint, so "zaakceptowany" and "do weryfikacji"
 * are told apart by reading them and not by their colour.
 *
 * The school's note gets a second line under the row. This group is not only
 * finished business: `outstandingDocuments` keeps every optional document out
 * of "Twoja kolej" whatever its state, so an optional attachment the school
 * rejected lands here, and without that line the learner would read
 * "odrzucony" and nowhere the reason for it. There is no document detail
 * screen to tap through to, and this screen is the only place a learner ever
 * sees `note` at all.
 */
function SettledDocumentRow({
    document,
    last = false,
}: {
    document: CourseDocument;
    last?: boolean;
}) {
    const status = DOCUMENT_STATUS[document.status];
    const fact =
        documentNumberLabel(document) ||
        (document.verifiedAt ? formatDate(document.verifiedAt) : '');

    const row = (
        <Row
            label={document.typeLabel}
            value={fact || status.label}
            hint={fact ? status.label.toLowerCase() : undefined}
            // An optional document can still come back for correction. The
            // learner has no upload for it here (only required documents are
            // theirs to send), but it must not read as settled either.
            danger={status.actionable}
            // The separator belongs under the whole entry, so a row carrying a
            // reason does not draw a line between itself and that reason.
            last={last || Boolean(document.note)}
        />
    );

    if (!document.note) return row;

    return (
        <View className={cn(!last && 'border-b border-border')}>
            {row}
            <Text className="px-5 pb-3 text-dense">{document.note}</Text>
        </View>
    );
}

/**
 * One line of the readiness checklist.
 *
 * The tick keeps the shape the old list had, and the state is spelled out
 * beside it: a checklist read in greyscale still has to say which line is done.
 */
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
