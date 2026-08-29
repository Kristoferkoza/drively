import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageCircle } from 'lucide-react-native';

import {
    Button,
    EmptyState,
    Input,
    KeyboardAvoiding,
    Screen,
    Text,
} from '@/components/ui';
import { ChatMessage } from '@/features/courses/ChatMessage';
import {
    fetchCourseChat,
    markCourseChatRead,
    sendCourseChatMessage,
} from '@/features/courses/api';
import { reportCourseChatMessage } from '@/features/moderation/api';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

export default function CourseChatScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const queryClient = useQueryClient();
    const [text, setText] = useState('');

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

    // Opening the thread clears its unread badge (best-effort). The badge is
    // drawn from the course list and the course card, so both are stale the
    // moment the server accepts this: a counter that survives reading the
    // message is worse than no counter at all (L26-MOB-C03).
    useEffect(() => {
        if (!uuid) return;
        void markCourseChatRead(uuid).then(() => {
            void queryClient.invalidateQueries({ queryKey: ['my-courses'] });
            void queryClient.invalidateQueries({
                queryKey: ['my-course', uuid],
            });
        });
    }, [queryClient, uuid]);

    useAuthErrorSignOut(error);

    const sendMutation = useMutation({
        mutationFn: (body: string) => sendCourseChatMessage(uuid, body),
        onSuccess: () => {
            setText('');
            void queryClient.invalidateQueries({ queryKey: chatKey });
        },
    });

    // Newest at the bottom: sort ascending, then feed an inverted list.
    const messagesDesc = useMemo(
        () =>
            [...(chat?.messages ?? [])].sort((a, b) =>
                b.createdAt.localeCompare(a.createdAt),
            ),
        [chat?.messages],
    );

    const submit = () => {
        const body = text.trim();
        if (body) sendMutation.mutate(body);
    };

    return (
        // The native stack header owns the top inset, so only guard the bottom.
        <Screen edges={['bottom']}>
            <Stack.Screen options={{ title: 'Wiadomości' }} />

            <KeyboardAvoiding verticalOffset={96} className="flex-1">
                {isLoading ? (
                    <View className="flex-1 items-center justify-center">
                        <ActivityIndicator />
                    </View>
                ) : error ? (
                    <View className="flex-1 justify-center gap-3 p-6">
                        <Text className="text-destructive">
                            Nie udało się wczytać wiadomości.
                        </Text>
                        <Button
                            variant="outline"
                            size="sm"
                            className="self-start"
                            onPress={() => refetch()}
                        >
                            Spróbuj ponownie
                        </Button>
                    </View>
                ) : messagesDesc.length === 0 ? (
                    <View className="flex-1 justify-center">
                        <EmptyState
                            icon={MessageCircle}
                            title="Brak wiadomości"
                            description="Napisz do szkoły, aby rozpocząć rozmowę."
                        />
                    </View>
                ) : (
                    <FlatList
                        className="flex-1"
                        contentContainerClassName="p-4"
                        data={messagesDesc}
                        inverted
                        keyExtractor={(message) => message.uuid}
                        renderItem={({ item }) => (
                            <ChatMessage
                                message={item}
                                onReport={
                                    item.isOwn
                                        ? undefined
                                        : (reason) =>
                                              reportCourseChatMessage(
                                                  uuid,
                                                  item.uuid,
                                                  reason,
                                              )
                                }
                            />
                        )}
                        ItemSeparatorComponent={() => <View className="h-3" />}
                        showsVerticalScrollIndicator={false}
                    />
                )}

                {!chat ? null : chat.canSend ? (
                    <View className="border-t border-border">
                        {sendMutation.isError && (
                            <Text className="px-4 pt-3 text-dense text-destructive">
                                Nie udało się wysłać wiadomości. Spróbuj
                                ponownie.
                            </Text>
                        )}
                        <View className="flex-row items-end gap-2 p-4">
                            <Input
                                className="max-h-32 flex-1"
                                value={text}
                                onChangeText={setText}
                                placeholder="Napisz wiadomość..."
                                multiline
                                maxLength={2000}
                                accessibilityLabel="Treść wiadomości"
                            />
                            <Button
                                size="sm"
                                loading={sendMutation.isPending}
                                disabled={!text.trim()}
                                onPress={submit}
                            >
                                Wyślij
                            </Button>
                        </View>
                    </View>
                ) : (
                    <Text className="border-t border-border p-4 text-dense text-muted-foreground">
                        Wysyłanie wiadomości jest niedostępne dla tego kursu.
                    </Text>
                )}
            </KeyboardAvoiding>
        </Screen>
    );
}
