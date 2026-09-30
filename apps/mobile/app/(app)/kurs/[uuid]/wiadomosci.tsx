import { useEffect } from 'react';
import { useLocalSearchParams } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { ChatThread } from '@/features/chat/ChatThread';
import {
    fetchCourseChat,
    markCourseChatRead,
    sendCourseChatMessage,
    type CourseChat,
} from '@/features/courses/api';
import { useMyCourse } from '@/features/courses/useMyCourse';
import { reportCourseChatMessage } from '@/features/moderation/api';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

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

    const chatKey = keys.courses.chat(uuid);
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
    const { data: course } = useMyCourse(uuid);

    // Read the unread boundary, then clear it. `query` rather than the one
    // above, whose cache may hold the previous visit's zero. The answer lives in
    // the mutation, because nothing invalidates a mutation result.
    const opening = useMutation({
        mutationFn: async () => {
            const opened = await queryClient.query({
                queryKey: chatKey,
                queryFn: () => fetchCourseChat(uuid),
                staleTime: 0,
            });

            // Not awaited: the landmark is already decided, so the reader does
            // not wait a second round trip for the badge to clear.
            void markCourseChatRead(uuid).then(() => {
                void queryClient.invalidateQueries({
                    queryKey: keys.courses.list,
                });
                void queryClient.invalidateQueries({
                    queryKey: keys.courses.detail(uuid),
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
        onSuccess: () =>
            void queryClient.invalidateQueries({ queryKey: chatKey }),
    });

    return (
        <ChatThread
            title="Wiadomości"
            header={{
                plate: course?.category,
                eyebrow: course?.courseLabel,
                title: course?.school.name ?? 'Wiadomości',
            }}
            messages={chat?.messages}
            query={{
                isLoading,
                isError: Boolean(error),
                // Re-opens the thread, not just the query: opening runs once on
                // mount and is what decides the landmark and clears the badge.
                onRetry: () => {
                    openThread();
                    void refetch();
                },
                loadingLabel: 'Wczytuję wiadomości',
                errorText: 'Nie udało się wczytać wiadomości.',
            }}
            emptyDescription="Napisz do szkoły, aby rozpocząć rozmowę."
            report={(message) =>
                message.isOwn
                    ? null
                    : (reason) =>
                          reportCourseChatMessage(uuid, message.uuid, reason)
            }
            unreadFrom={opening.data ?? null}
            composer={
                chat?.canSend
                    ? {
                          placeholder: 'Napisz wiadomość…',
                          pending: sendMutation.isPending,
                          failed: sendMutation.isError,
                          onSend: (body, clear) =>
                              sendMutation.mutate(body, { onSuccess: clear }),
                      }
                    : undefined
            }
            composerUnavailable={
                chat && !chat.canSend
                    ? 'Wysyłanie wiadomości jest niedostępne dla tego kursu.'
                    : undefined
            }
        />
    );
}
