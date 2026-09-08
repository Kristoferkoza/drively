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

// The server's count names the newest received messages, and it is turned into
// a uuid at once: a count re-applied to a growing list would slide the landmark
// forward when the school answers while the screen is open.
function firstUnreadUuid(chat: CourseChat): string | null {
    if (chat.unreadCount <= 0) return null;

    const received = chat.messages
        .filter((message) => !message.isOwn)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    // More unread than one page holds means everything visible here is new.
    const from = Math.max(0, received.length - chat.unreadCount);
    return received[from]?.uuid ?? null;
}

// The header states no unread number: it would be false by the time the reader
// reached the bottom. The count's one honest use is positional, as the "Nowe"
// line inside the transcript, which marks a place rather than a quantity.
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

    // The chat payload carries no licence category, which the header plate
    // needs. Same key as the course screen, so arriving from there is free, and
    // a failure leaves the thread rendered rather than gating it.
    const { data: course } = useQuery({
        queryKey: ['my-course', uuid],
        queryFn: () => fetchMyCourse(uuid),
        enabled: Boolean(uuid),
    });

    // Read the unread boundary, then clear it: `markCourseChatRead` moves
    // `last_read_at` to now, so every later payload reports zero. `fetchQuery`
    // rather than the query above, whose cached payload may be the previous
    // visit's zero when a push notification brings the learner back inside
    // `gcTime`. The answer lives in the mutation because nothing invalidates a
    // mutation result, so a reply refetching the thread cannot move the mark.
    const opening = useMutation({
        mutationFn: async () => {
            const opened = await queryClient.fetchQuery({
                queryKey: chatKey,
                queryFn: () => fetchCourseChat(uuid),
                staleTime: 0,
            });

            // Not awaited: the landmark is already decided, so the reader does
            // not wait a second round trip for the badge to clear.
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
                            // Re-opens the thread, not just the query: opening
                            // runs once on mount and is what decides the
                            // landmark and clears the badge.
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

// The list is inverted to open on the newest message, and `buildTranscript`
// already reversed the rows, which makes the footer the top of the screen and
// the right place for the truncation note.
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

// Says "Nowe" as well as carrying the accent colour, because colour is never
// the only signal.
function UnreadMarker() {
    return (
        <View className="flex-row items-center gap-3 pb-1 pt-4">
            <Label className="text-link">Nowe</Label>
            <View className="h-px flex-1 bg-primary" />
        </View>
    );
}

// The landmark is drawn inside the first unread cell rather than spliced into
// the row array: an inverted FlatList flips each cell back the right way up, so
// no index has to be reasoned about backwards. "Zgłoś" is visible under every
// received message because store policy requires reporting to be reachable
// without a hidden gesture. `isOwn` is the backend's, never re-derived here.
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

// The divider runs full width against the screen's own padding, so the composer
// reads as a separate surface rather than as the last turn.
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
