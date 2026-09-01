import { useEffect, useMemo, useState } from 'react';
import { FlatList, View, type TextStyle } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageCircle } from 'lucide-react-native';

import {
    Button,
    EmptyState,
    Input,
    KeyboardAvoiding,
    Label,
    QueryState,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import {
    fetchCourseChat,
    fetchMyCourse,
    markCourseChatRead,
    sendCourseChatMessage,
    type ChatMessage,
    type CourseChat,
} from '@/features/courses/api';
import { ReportButton } from '@/features/moderation/ReportButton';
import { reportCourseChatMessage } from '@/features/moderation/api';
import {
    buildTranscript,
    describeTranscriptTruncation,
    type TranscriptRow,
} from '@/lib/chatTranscript';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

/**
 * Where the unread run begins, as the uuid of its oldest message.
 *
 * The count is the server's: `_unread_filter` takes the messages created after
 * this learner's `last_read_at` that the learner did not send, so the newest
 * `unreadCount` received messages are exactly the unread ones.
 *
 * It is turned into a uuid immediately, and that is the whole point. A count has
 * to be re-applied to a list that keeps growing, so the school answering while
 * the screen is open would slide the landmark forward over messages the reader
 * had already been told were new. A uuid names one message for good.
 */
function firstUnreadUuid(chat: CourseChat): string | null {
    if (chat.unreadCount <= 0) return null;

    const received = chat.messages
        .filter((message) => !message.isOwn)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    // More unread than one page holds means everything visible here is new.
    const from = Math.max(0, received.length - chat.unreadCount);
    return received[from]?.uuid ?? null;
}

/**
 * The learner's thread with their school.
 *
 * The header names the school rather than repeating the navigator's title, and
 * states no number at all. "Nowe wiadomości: 3" would be false by the time the
 * reader reached the bottom of the screen, and a number at the top of a screen
 * is read as the current state, not as a souvenir of the moment it opened. The
 * count has one honest use here and it is positional: the "Nowe" line inside the
 * transcript, which says where reading stopped and stays true because it marks a
 * place rather than a quantity.
 */
export default function CourseChatScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const queryClient = useQueryClient();
    const [draft, setDraft] = useState('');

    const chatKey = ['my-course', uuid, 'chat'];
    const {
        data: chat,
        isLoading,
        error,
        refetch,
    } = useQuery({
        queryKey: chatKey,
        queryFn: () => fetchCourseChat(uuid),
        enabled: Boolean(uuid),
    });

    useAuthErrorSignOut(error);

    // The same key and fetcher the course screen already uses, so arriving from
    // there costs no request. The chat payload names neither the course nor its
    // licence category, and without a category the plate has nothing true to
    // carry. It enriches the header rather than gating the thread: if it fails,
    // the messages still render, exactly as `egzaminy.tsx` and `jazdy.tsx` treat
    // the same query.
    const { data: course } = useQuery({
        queryKey: ['my-course', uuid],
        queryFn: () => fetchMyCourse(uuid),
        enabled: Boolean(uuid),
    });

    /**
     * Opening the thread: read where the unread run starts, then clear it.
     *
     * The two steps contradict each other, so the order is the feature.
     * `markCourseChatRead` moves `last_read_at` to now and every payload after
     * it reports zero, which is why the boundary is read off a payload fetched
     * before the POST goes out (L26-MOB-C03).
     *
     * `queryClient.fetchQuery` rather than the query above, because the payload
     * that query holds is not necessarily one this visit fetched. A push
     * notification brings the learner back well inside the five-minute
     * `gcTime`, the previous visit already wrote zero into that entry, and a
     * boundary read off it would be missing in exactly the flow this exists
     * for.
     *
     * Holding the answer in the mutation rather than in state is what keeps it
     * still: nothing invalidates a mutation result, so the learner's own reply
     * refetching the thread cannot move the landmark, and no effect calls a
     * setter.
     */
    const opening = useMutation({
        mutationFn: async () => {
            const opened = await queryClient.fetchQuery({
                queryKey: chatKey,
                queryFn: () => fetchCourseChat(uuid),
                staleTime: 0,
            });

            // Clearing the badge is best-effort and not awaited: the landmark
            // is already decided, so the reader sees it without waiting for a
            // second round trip. The badge is drawn from the course list and
            // the course card, so both are stale the moment the server accepts
            // this, and a counter that survives reading the message is worse
            // than no counter at all.
            void markCourseChatRead(uuid).then(() => {
                void queryClient.invalidateQueries({
                    queryKey: ['my-courses'],
                });
                void queryClient.invalidateQueries({
                    queryKey: ['my-course', uuid],
                });
            });

            return firstUnreadUuid(opened);
        },
    });
    const openThread = opening.mutate;

    useEffect(() => {
        if (uuid) openThread();
    }, [uuid, openThread]);

    const sendMutation = useMutation({
        mutationFn: (body: string) => sendCourseChatMessage(uuid, body),
        onSuccess: () => {
            setDraft('');
            void queryClient.invalidateQueries({ queryKey: chatKey });
        },
    });

    const messages = chat?.messages;
    // The clock is read once, here, and handed to the helper. Every day heading
    // in one render then agrees about which day is "Dziś", and the grouping
    // stays a pure function the tests can pin to a fixed date.
    const rows = useMemo(
        () => buildTranscript(messages ?? [], new Date()),
        [messages],
    );
    const truncation = describeTranscriptTruncation(messages?.length ?? 0);

    const submit = () => {
        const body = draft.trim();
        if (body) sendMutation.mutate(body);
    };

    return (
        // The native stack header owns the top inset, so only guard the bottom.
        <Screen edges={['bottom']}>
            <Stack.Screen options={{ title: 'Wiadomości' }} />

            <KeyboardAvoiding className="flex-1" verticalOffset={96}>
                <ScreenHeader
                    plate={course?.category}
                    eyebrow={course?.courseLabel}
                    title={course?.school.name ?? 'Wiadomości'}
                />

                {/* The horizontal padding lives here rather than on the
                    transcript. QueryState renders its error branch as a bare
                    gap-3 View with no padding of its own, so without this "Nie
                    udało się wczytać wiadomości." and its retry button sit
                    flush against both edges of the phone. */}
                <View className="flex-1 px-5">
                    <View className="flex-1">
                        <QueryState
                            skeleton="list"
                            loadingLabel="Wczytuję wiadomości"
                            isLoading={isLoading}
                            isError={Boolean(error)}
                            // Re-opens the thread, not just the query. Opening
                            // is what decides the unread landmark and what
                            // clears the badge, and it runs once on mount: a
                            // retry that only refetched left the reader with a
                            // thread they had just read and a counter still
                            // saying it was unread.
                            onRetry={() => {
                                openThread();
                                void refetch();
                            }}
                            errorText="Nie udało się wczytać wiadomości."
                        >
                            <Transcript
                                rows={rows}
                                truncation={truncation}
                                unreadFrom={opening.data ?? null}
                                courseUuid={uuid}
                            />
                        </QueryState>
                    </View>

                    {!chat ? null : chat.canSend ? (
                        <Composer
                            value={draft}
                            onChange={setDraft}
                            onSend={submit}
                            pending={sendMutation.isPending}
                            failed={sendMutation.isError}
                        />
                    ) : (
                        <Text className="-mx-5 border-t border-border px-5 py-4 text-dense text-muted-foreground">
                            Wysyłanie wiadomości jest niedostępne dla tego
                            kursu.
                        </Text>
                    )}
                </View>
            </KeyboardAvoiding>
        </Screen>
    );
}

/**
 * The thread itself.
 *
 * The list is inverted so it opens on the newest message; `buildTranscript`
 * already reversed the rows for that, which also makes the list footer the top
 * of the screen. That is where the note about the truncated history belongs:
 * somebody who scrolled back to the beginning is exactly the person deciding
 * whether an older message is missing or was never sent.
 */
function Transcript({
    rows,
    truncation,
    unreadFrom,
    courseUuid,
}: {
    rows: TranscriptRow<ChatMessage>[];
    truncation: string | null;
    unreadFrom: string | null;
    courseUuid: string;
}) {
    if (rows.length === 0) {
        return (
            <View className="flex-1 justify-center">
                <EmptyState
                    icon={MessageCircle}
                    title="Brak wiadomości"
                    description="Napisz do szkoły, aby rozpocząć rozmowę."
                />
            </View>
        );
    }

    return (
        <FlatList
            className="flex-1"
            contentContainerClassName="py-4"
            data={rows}
            inverted
            keyExtractor={(row) => row.key}
            renderItem={({ item }) =>
                item.kind === 'day' ? (
                    <DaySeparator label={item.label} />
                ) : (
                    <MessageTurn
                        message={item.message}
                        time={item.time}
                        firstUnread={item.message.uuid === unreadFrom}
                        courseUuid={courseUuid}
                    />
                )
            }
            ListFooterComponent={
                truncation ? (
                    <Text className="pb-4 text-center text-caption text-muted-foreground">
                        {truncation}
                    </Text>
                ) : null
            }
            showsVerticalScrollIndicator={false}
        />
    );
}

// The date, said once for the whole day, on a ruled uppercase Label. Repeating
// "dd.mm.yyyy, hh:mm" under every message spent a line per message on the one
// fact that changes least.
function DaySeparator({ label }: { label: string }) {
    return (
        <View className="flex-row items-center gap-3 pb-2 pt-4">
            <Label style={TABULAR}>{label}</Label>
            <View className="h-px flex-1 bg-border" />
        </View>
    );
}

/**
 * The one landmark on this screen: where reading stopped last time.
 *
 * Drawn in the accent colour and also saying "Nowe", because colour is never
 * the only signal (DESIGN.md §5).
 */
function UnreadMarker() {
    return (
        <View className="flex-row items-center gap-3 pb-1 pt-4">
            <Label className="text-link">Nowe</Label>
            <View className="h-px flex-1 bg-primary" />
        </View>
    );
}

/**
 * One turn: who spoke, at what time, and what they said.
 *
 * The landmark is drawn inside the cell of the first unread message rather than
 * spliced into the row array. An inverted FlatList flips every cell back the
 * right way up, so a child above the turn is drawn above it and no index has to
 * be reasoned about backwards.
 *
 * "Zgłoś" is rendered under every received message rather than behind a tap on
 * the message, and that is not a style choice. It is the store-compliance
 * mechanism QA-STORE-005/D1 exists for (Apple 1.2), the school side renders it
 * the same way, and an affordance whose only announcement is an accessibility
 * hint is invisible to the sighted majority. `isOwn` is the backend's own
 * (`sender_id == user.pk`); nothing here re-derives who sent what.
 */
function MessageTurn({
    message,
    time,
    firstUnread,
    courseUuid,
}: {
    message: ChatMessage;
    time: string;
    firstUnread: boolean;
    courseUuid: string;
}) {
    return (
        <View testID={`chat-message-${message.uuid}`}>
            {firstUnread ? <UnreadMarker /> : null}

            <View className="gap-1 py-2">
                <View className="flex-row items-baseline gap-2">
                    <Text weight="bold" className="shrink text-dense">
                        {message.senderName}
                    </Text>
                    <Text
                        className="text-caption text-muted-foreground"
                        style={TABULAR}
                    >
                        {time}
                    </Text>
                </View>

                <Text className="text-dense">{message.body}</Text>

                {!message.isOwn && (
                    <ReportButton
                        onReport={(reason) =>
                            reportCourseChatMessage(
                                courseUuid,
                                message.uuid,
                                reason,
                            )
                        }
                    />
                )}
            </View>
        </View>
    );
}

/**
 * The message box, pinned under the transcript.
 *
 * Its divider runs the full width (`-mx-5` against the screen's own padding),
 * so the composer reads as a separate surface instead of as the last turn of the
 * conversation.
 */
function Composer({
    value,
    onChange,
    onSend,
    pending,
    failed,
}: {
    value: string;
    onChange: (next: string) => void;
    onSend: () => void;
    pending: boolean;
    failed: boolean;
}) {
    return (
        <View className="-mx-5 border-t border-border px-5 py-3">
            {failed && (
                <Text
                    className="pb-2 text-dense text-destructive"
                    accessibilityRole="alert"
                >
                    Nie udało się wysłać wiadomości. Spróbuj ponownie.
                </Text>
            )}

            <View className="flex-row items-end gap-2">
                <Input
                    value={value}
                    onChangeText={onChange}
                    multiline
                    maxLength={2000}
                    placeholder="Napisz wiadomość…"
                    className="max-h-32 flex-1"
                    editable={!pending}
                    textAlignVertical="top"
                    accessibilityLabel="Treść wiadomości"
                />
                <Button
                    size="sm"
                    loading={pending}
                    disabled={!value.trim()}
                    onPress={onSend}
                >
                    Wyślij
                </Button>
            </View>
        </View>
    );
}
