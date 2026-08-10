import { Pressable, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { MessageCircle } from 'lucide-react-native';

import {
    Badge,
    Card,
    EmptyState,
    Heading,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import {
    fetchSchoolChatThreads,
    type ChatThread,
} from '@/features/schoolChat/api';
import { groupThreads, previewLine } from '@/features/schoolChat/threads';
import { formatDateTime } from '@/lib/date';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * The school's conversations, ordered by whose turn it is.
 *
 * A queue sorted purely by time buries the one unanswered question under ten
 * finished conversations, so threads the school owes a reply to come first -
 * unread ones and ones whose last word was the learner's.
 */
export default function SchoolThreadsScreen() {
    const access = useSchoolAccess('chat:view');
    const schoolUuid = access.schoolUuid;

    const threads = useQuery({
        queryKey: ['school-chat-threads', schoolUuid],
        queryFn: () => fetchSchoolChatThreads(schoolUuid as string),
        enabled: !!schoolUuid,
    });
    useAuthErrorSignOut(threads.error);

    const groups = threads.data
        ? groupThreads(threads.data)
        : { waitingOnUs: [], answered: [] };

    return (
        <Screen scroll edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen
                options={{ headerShown: true, title: 'Wiadomości' }}
            />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do wiadomości szkoły."
            >
                <QueryState
                    skeleton="list"
                    loadingLabel="Wczytuję wiadomości"
                    isLoading={threads.isLoading}
                    isError={!!threads.error}
                    onRetry={threads.refetch}
                    errorText="Nie udało się wczytać wiadomości."
                >
                    {threads.data?.length === 0 ? (
                        <EmptyState
                            icon={MessageCircle}
                            title="Brak rozmów"
                            description="Nikt jeszcze nie napisał do szkoły. Rozmowa zaczyna się od kursanta albo od Ciebie na jego karcie."
                        />
                    ) : (
                        <View className="gap-6">
                            {groups.waitingOnUs.length > 0 ? (
                                <Section
                                    title="Czekają na odpowiedź"
                                    threads={groups.waitingOnUs}
                                />
                            ) : null}
                            {groups.answered.length > 0 ? (
                                <Section
                                    title="Odpowiedziane"
                                    threads={groups.answered}
                                />
                            ) : null}
                        </View>
                    )}
                </QueryState>
            </SchoolGate>
        </Screen>
    );
}

function Section({ title, threads }: { title: string; threads: ChatThread[] }) {
    return (
        <View className="gap-3">
            <Heading className="text-lg">{title}</Heading>
            {threads.map((thread) => (
                <ThreadRow key={thread.enrollmentUuid} thread={thread} />
            ))}
        </View>
    );
}

function ThreadRow({ thread }: { thread: ChatThread }) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Rozmowa z ${thread.studentName}`}
            onPress={() =>
                router.push(`/szkola/wiadomosci/${thread.enrollmentUuid}`)
            }
            className="active:opacity-70"
        >
            <Card className="gap-1">
                <View className="flex-row items-center gap-2">
                    <Text weight="bold" className="flex-1">
                        {thread.studentName}
                    </Text>
                    {thread.unreadCount > 0 ? (
                        <Badge variant="destructive">
                            {String(thread.unreadCount)}
                        </Badge>
                    ) : null}
                </View>

                <Text className="text-sm text-muted-foreground">
                    {previewLine(thread)}
                </Text>

                <Text className="text-xs text-muted-foreground">
                    {`kat. ${thread.category} · ${formatDateTime(
                        thread.lastMessageAt,
                    )}`}
                </Text>
            </Card>
        </Pressable>
    );
}
