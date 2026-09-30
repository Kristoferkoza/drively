import { useEffect } from 'react';
import { useLocalSearchParams } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { ChatThread } from '@/features/chat/ChatThread';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { reportSchoolChatMessage } from '@/features/moderation/api';
import {
    fetchSchoolConversation,
    markConversationRead,
    sendSchoolMessage,
} from '@/features/schoolChat/api';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// Opening marks the thread read: the unread count is about what this member has
// looked at. The header states nothing else, because the endpoint answers with the
// newest 200 messages and no total, so any count would print the page cap.
export default function SchoolConversationScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const access = useSchoolAccess('chat:view');
    const schoolUuid = access.schoolUuid;
    const queryClient = useQueryClient();

    const conversation = useQuery({
        queryKey: keys.chat.conversation(schoolUuid, uuid),
        queryFn: () => fetchSchoolConversation(schoolUuid as string, uuid),
        enabled: !!schoolUuid && !!uuid,
    });
    useAuthErrorSignOut(conversation.error);

    const loaded = conversation.isSuccess;
    useEffect(() => {
        if (!loaded || !schoolUuid || !uuid) return;
        void markConversationRead(schoolUuid, uuid).then(() =>
            queryClient.invalidateQueries({
                queryKey: keys.chat.all,
            }),
        );
    }, [loaded, schoolUuid, uuid, queryClient]);

    const send = useMutation({
        mutationFn: (body: string) =>
            sendSchoolMessage(schoolUuid as string, uuid, body),
        onSuccess: () => {
            void conversation.refetch();
            void queryClient.invalidateQueries({
                queryKey: keys.chat.all,
            });
        },
    });

    return (
        <ChatThread
            title="Rozmowa"
            header={{
                plate: conversation.data?.category,
                eyebrow: access.activeSchool?.schoolName,
                title: conversation.data?.studentName ?? 'Rozmowa',
            }}
            messages={conversation.data?.messages}
            query={{
                isLoading: conversation.isLoading,
                isError: !!conversation.error,
                onRetry: () => void conversation.refetch(),
                loadingLabel: 'Wczytuję rozmowę',
                errorText: 'Nie udało się wczytać rozmowy.',
            }}
            emptyDescription="Nikt jeszcze nic tu nie napisał. Zacznij rozmowę od wiadomości do kursanta."
            // The school reports only what the learner wrote, never its own staff.
            report={(message) =>
                message.senderRole === 'staff' || !schoolUuid
                    ? null
                    : (reason) =>
                          reportSchoolChatMessage(
                              schoolUuid,
                              uuid,
                              message.uuid,
                              reason,
                          )
            }
            composer={{
                placeholder: 'Napisz do kursanta…',
                pending: send.isPending,
                failed: send.isError,
                onSend: (body, clear) =>
                    send.mutate(body, { onSuccess: clear }),
            }}
            gate={(content) => (
                <SchoolGate
                    access={access}
                    deniedDescription="Nie masz uprawnień do wiadomości szkoły."
                >
                    {content}
                </SchoolGate>
            )}
        />
    );
}
