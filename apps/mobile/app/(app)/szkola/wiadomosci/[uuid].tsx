import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
    Button,
    Card,
    Input,
    KeyboardAvoiding,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { ReportButton } from '@/features/moderation/ReportButton';
import { reportSchoolChatMessage } from '@/features/moderation/api';
import {
    fetchSchoolConversation,
    markConversationRead,
    sendSchoolMessage,
    type ChatMessage,
} from '@/features/schoolChat/api';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/date';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * One conversation with a learner, from the school's side.
 *
 * Opening it marks the thread read - the unread count is about what this member
 * has looked at, so firing that on message arrival would clear a badge nobody
 * saw.
 */
export default function SchoolConversationScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const access = useSchoolAccess('chat:view');
    const schoolUuid = access.schoolUuid;
    const queryClient = useQueryClient();
    const [draft, setDraft] = useState('');

    const messages = useQuery({
        queryKey: ['school-conversation', schoolUuid, uuid],
        queryFn: () => fetchSchoolConversation(schoolUuid as string, uuid),
        enabled: !!schoolUuid && !!uuid,
    });
    useAuthErrorSignOut(messages.error);

    const loaded = messages.isSuccess;
    useEffect(() => {
        if (!loaded || !schoolUuid || !uuid) return;
        void markConversationRead(schoolUuid, uuid).then(() =>
            queryClient.invalidateQueries({
                queryKey: ['school-chat-threads'],
            }),
        );
    }, [loaded, schoolUuid, uuid, queryClient]);

    const send = useMutation({
        mutationFn: () =>
            sendSchoolMessage(schoolUuid as string, uuid, draft.trim()),
        onSuccess: () => {
            setDraft('');
            void messages.refetch();
            void queryClient.invalidateQueries({
                queryKey: ['school-chat-threads'],
            });
        },
    });

    return (
        <KeyboardAvoiding className="flex-1">
            <Screen scroll edges={['bottom']} className="gap-4 p-6">
                <Stack.Screen options={{ title: 'Rozmowa' }} />

                <SchoolGate
                    access={access}
                    deniedDescription="Nie masz uprawnień do wiadomości szkoły."
                >
                    <View className="gap-4">
                        <QueryState
                            isLoading={messages.isLoading}
                            isError={!!messages.error}
                            onRetry={messages.refetch}
                            errorText="Nie udało się wczytać rozmowy."
                        >
                            <View className="gap-3">
                                {messages.data?.map((message) => (
                                    <MessageBubble
                                        key={message.uuid}
                                        message={message}
                                        schoolUuid={schoolUuid}
                                        enrollmentUuid={uuid}
                                    />
                                ))}
                            </View>
                        </QueryState>

                        <View className="gap-2">
                            <Input
                                value={draft}
                                onChangeText={setDraft}
                                multiline
                                maxLength={2000}
                                placeholder="Napisz do kursanta…"
                                className="min-h-[80px] py-3"
                                editable={!send.isPending}
                                textAlignVertical="top"
                            />
                            <Button
                                loading={send.isPending}
                                disabled={!draft.trim()}
                                onPress={() => send.mutate()}
                            >
                                Wyślij
                            </Button>
                            {send.isError && (
                                <Text
                                    className="text-dense text-destructive"
                                    accessibilityRole="alert"
                                >
                                    Nie udało się wysłać wiadomości. Spróbuj
                                    ponownie.
                                </Text>
                            )}
                        </View>
                    </View>
                </SchoolGate>
            </Screen>
        </KeyboardAvoiding>
    );
}

function MessageBubble({
    message,
    schoolUuid,
    enrollmentUuid,
}: {
    message: ChatMessage;
    schoolUuid?: string;
    enrollmentUuid: string;
}) {
    const isStaff = message.senderRole === 'staff';

    return (
        <Card
            className={cn(
                'max-w-[85%] gap-1',
                isStaff ? 'self-end bg-muted' : 'self-start',
            )}
        >
            <Text className="text-dense">{message.body}</Text>
            <Text className="text-caption text-muted-foreground">
                {`${message.senderName} · ${formatDateTime(message.createdAt)}`}
            </Text>
            {!isStaff && schoolUuid && (
                <ReportButton
                    onReport={(reason) =>
                        reportSchoolChatMessage(
                            schoolUuid,
                            enrollmentUuid,
                            message.uuid,
                            reason,
                        )
                    }
                />
            )}
        </Card>
    );
}
