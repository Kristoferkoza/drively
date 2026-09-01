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
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { ReportButton } from '@/features/moderation/ReportButton';
import { reportSchoolChatMessage } from '@/features/moderation/api';
import {
    fetchSchoolConversation,
    markConversationRead,
    sendSchoolMessage,
    type ChatMessage,
} from '@/features/schoolChat/api';
import {
    buildTranscript,
    describeTranscriptTruncation,
    type TranscriptRow,
} from '@/lib/chatTranscript';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

/**
 * One conversation with a learner, from the school's side.
 *
 * Opening it marks the thread read - the unread count is about what this member
 * has looked at, so firing that on message arrival would clear a badge nobody
 * saw.
 *
 * The header names the learner and their licence category out of this screen's
 * own response: the staff endpoint returns `studentName` and `category`
 * alongside the messages, so there is no second request and no other screen's
 * cache to miss on a deep link. It states nothing else on purpose. The endpoint
 * answers with the newest 200 messages and no total, so a count taken from what
 * arrived would print the page cap rather than the length of the thread, and
 * the date of its oldest row is not the date the conversation began.
 */
export default function SchoolConversationScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const access = useSchoolAccess('chat:view');
    const schoolUuid = access.schoolUuid;
    const queryClient = useQueryClient();
    const [draft, setDraft] = useState('');

    const conversation = useQuery({
        queryKey: ['school-conversation', schoolUuid, uuid],
        queryFn: () => fetchSchoolConversation(schoolUuid as string, uuid),
        enabled: !!schoolUuid && !!uuid,
    });
    useAuthErrorSignOut(conversation.error);

    const loaded = conversation.isSuccess;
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
            void conversation.refetch();
            void queryClient.invalidateQueries({
                queryKey: ['school-chat-threads'],
            });
        },
    });

    const messages = conversation.data?.messages;
    // The clock is read once, here, and handed to the helper. Every day heading
    // in one render then agrees about which day is "Dziś", and the grouping
    // stays a pure function the tests can pin to a fixed date.
    const rows = useMemo(
        () => buildTranscript(messages ?? [], new Date()),
        [messages],
    );
    const truncation = describeTranscriptTruncation(messages?.length ?? 0);

    return (
        <Screen edges={['bottom']}>
            <Stack.Screen options={{ title: 'Rozmowa' }} />

            <KeyboardAvoiding className="flex-1" verticalOffset={96}>
                <ScreenHeader
                    plate={conversation.data?.category}
                    eyebrow={access.activeSchool?.schoolName}
                    title={conversation.data?.studentName ?? 'Rozmowa'}
                />

                {/* The horizontal padding lives here rather than on the
                    transcript. SchoolGate and QueryState both render their
                    error branch as a bare gap-3 View with no padding of their
                    own, and it used to come from the Screen: without it "Nie
                    udało się wczytać danych szkoły." and its retry button sit
                    flush against both edges of the phone. */}
                <View className="flex-1 px-5">
                    <SchoolGate
                        access={access}
                        deniedDescription="Nie masz uprawnień do wiadomości szkoły."
                    >
                        <View className="flex-1">
                            <QueryState
                                skeleton="list"
                                loadingLabel="Wczytuję rozmowę"
                                isLoading={conversation.isLoading}
                                isError={!!conversation.error}
                                onRetry={conversation.refetch}
                                errorText="Nie udało się wczytać rozmowy."
                            >
                                <Transcript
                                    rows={rows}
                                    truncation={truncation}
                                    schoolUuid={schoolUuid}
                                    enrollmentUuid={uuid}
                                />
                            </QueryState>
                        </View>

                        <Composer
                            value={draft}
                            onChange={setDraft}
                            onSend={() => send.mutate()}
                            pending={send.isPending}
                            failed={send.isError}
                        />
                    </SchoolGate>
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
    schoolUuid,
    enrollmentUuid,
}: {
    rows: TranscriptRow<ChatMessage>[];
    truncation: string | null;
    schoolUuid?: string;
    enrollmentUuid: string;
}) {
    if (rows.length === 0) {
        return (
            <View className="flex-1 justify-center">
                <EmptyState
                    icon={MessageCircle}
                    title="Brak wiadomości"
                    description="Nikt jeszcze nic tu nie napisał. Zacznij rozmowę od wiadomości do kursanta."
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
                        schoolUuid={schoolUuid}
                        enrollmentUuid={enrollmentUuid}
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
 * One turn: who spoke, at what time, and what they said.
 *
 * "Zgłoś" is rendered under every incoming message rather than behind a tap on
 * the message, and that is not a style choice. It is the store-compliance
 * mechanism QA-STORE-005/D1 exists for (Apple 1.2), the learner-side screen
 * renders it the same way, and an affordance whose only announcement is an
 * accessibility hint is invisible to the sighted majority.
 */
function MessageTurn({
    message,
    time,
    schoolUuid,
    enrollmentUuid,
}: {
    message: ChatMessage;
    time: string;
    schoolUuid?: string;
    enrollmentUuid: string;
}) {
    const isStaff = message.senderRole === 'staff';

    return (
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
        </View>
    );
}

/**
 * The message box, pinned under the transcript.
 *
 * Its divider runs the full width (`-mx-5` against the screen's own padding),
 * so the composer reads as a separate surface instead of as the last row of the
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
                    placeholder="Napisz do kursanta…"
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
